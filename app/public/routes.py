"""Home page, favorites, uploads, legal placeholders, health check."""
from datetime import date, timedelta

from flask import abort, current_app, jsonify, render_template, request, send_from_directory, url_for
from sqlalchemy import select, text

from ..extensions import db, limiter
from ..models import Event
from ..services.events import (EventFilter, day_start, find_occurrences, first_per_event, group_by_day,
                               highlight_sort_key, upcoming_dates)
from ..services.offers import current_offers_query
from ..services.stats import track
from ..templating import format_when
from ..utils.color import vivid
from ..utils.timeutils import now_local
from . import bp

HOME_WEEKS = 5  # length of the day strip
HOME_DAYS = 7  # days with events shown below it


@bp.get("/")
def home():
    """Agenda like the app's start screen: a strip of days, then what is on from the chosen day."""
    now = now_local()
    today = now.date()
    monday = today - timedelta(days=today.weekday())
    strip = [monday + timedelta(days=i) for i in range(7 * HOME_WEEKS)]
    try:
        selected = date.fromisoformat(request.args.get("tag", ""))
    except ValueError:
        selected = today
    if not today <= selected <= strip[-1]:
        selected = today

    occurrences = find_occurrences(EventFilter(now, day_start(strip[-1] + timedelta(days=1))))
    by_day = group_by_day(occurrences, today, strip[-1])
    # An event over several days is listed once, not again under every day.
    seen, agenda = set(), []
    for day in [selected, *sorted(d for d in by_day if d > selected)]:
        items = [o for o in by_day.get(day, []) if (o.event.id, o.start) not in seen]
        seen.update((o.event.id, o.start) for o in items)
        if items or day == selected:
            agenda.append((day, items))
        if len(agenda) == HOME_DAYS:
            break

    # Highlights: Tipp and Partner entries first (labelled on the card), then simply what comes next.
    upcoming = first_per_event([o for o in occurrences if (o.end or o.start).date() >= selected])
    highlights = sorted(upcoming, key=highlight_sort_key)[:4]

    offers = db.session.scalars(current_offers_query().limit(4)).all()
    track("page:home")
    return render_template("public/home.html", strip=strip, selected=selected, today=today,
                           days_with_events=set(by_day), agenda=agenda, highlights=highlights, offers=offers)


@bp.get("/merkliste")
def favorites():
    return render_template("public/favorites.html")


@bp.get("/api/merkliste")
@limiter.limit("60/minute")
def favorites_data():
    """Card data for event slugs saved in the visitor's localStorage."""
    slugs = [s for s in request.args.get("slugs", "").split(",") if s][:50]
    if not slugs:
        return jsonify([])
    now = now_local()
    events = db.session.scalars(select(Event).where(Event.slug.in_(slugs))).all()
    result = []
    for event in events:
        if not event.is_public:
            continue
        upcoming = upcoming_dates(event, now, limit=1)
        start, end = upcoming[0] if upcoming else (event.start_at, event.end_at)
        result.append({
            "slug": event.slug,
            "title": event.title,
            "url": url_for("public.event_detail", slug=event.slug),
            "when": format_when(start, end),
            "location": event.location_name or "",
            "past": not upcoming,
            "color": vivid(event.category.color if event.category else None),
            "sort": start.isoformat(),
        })
    result.sort(key=lambda r: (r["past"], r["sort"]))
    return jsonify(result)


@bp.get("/uploads/<path:filename>")
def uploaded_file(filename):
    # In production nginx serves /uploads directly; this is the development fallback.
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename, max_age=31536000)


LEGAL_PAGES = {
    "impressum": "footer.impressum",
    "datenschutz": "footer.privacy",
    "agb": "footer.terms",
    "kontakt": "footer.contact",
}


@bp.get("/<any(impressum, datenschutz, agb, kontakt):page>")
def legal(page):
    # Legal texts are long-form content per language: templates/legal/<page>.html
    if page not in LEGAL_PAGES:
        abort(404)
    return render_template(f"legal/{page}.html", page=page, title_key=LEGAL_PAGES[page])


@bp.get("/healthz")
@limiter.exempt
def healthz():
    """Used by monitoring / the deploy script to check app and database."""
    db.session.execute(text("SELECT 1"))
    return jsonify(status="ok")
