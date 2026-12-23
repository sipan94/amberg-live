/** Create / edit / delete an event (same fields and checks as the website's form). */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, View } from "react-native";

import { ChoiceChips, DateTimeField, ImageField, Notice, SmallButton, SwitchRow, TextField } from "@/components/form";
import { FormScreen } from "@/components/FormScreen";
import { AppText, Button, ErrorState, Loading } from "@/components/ui";
import { t } from "@/i18n/de";
import { api, ApiError } from "@/lib/api";
import { useUnsavedGuard } from "@/lib/guard";
import { goBack } from "@/lib/nav";
import { toast } from "@/lib/toast";
import { FieldErrors, PickedImage, submitForm } from "@/lib/forms";
import type { FormOptions, MyEvent, Overview, SaveResult } from "@/lib/types";
import { space } from "@/theme";

const split = (iso: string | null) => (iso ? { date: iso.slice(0, 10), time: iso.slice(11, 16) } : { date: "", time: "" });

/** A new form (not the old state) when "copy" opens the same screen again. */
export default function EventFormScreen() {
  const { id, copy } = useLocalSearchParams<{ id?: string; copy?: string }>();
  return <EventForm key={`${id ?? ""}|${copy ?? ""}`} />;
}

function EventForm() {
  const { id, admin, copy } = useLocalSearchParams<{ id?: string; admin?: string; copy?: string }>();
  const editing = !!id;
  const sourceId = id ?? copy; // "copy": a new event filled from an existing one
  const asAdmin = admin === "1"; // admin edits any entry; status stays as it is
  const itemPath = asAdmin ? `/admin/event/${sourceId}` : `/me/events/${sourceId}`;
  const queryClient = useQueryClient();
  const options = useQuery({ queryKey: ["form-options"], queryFn: () => api<FormOptions>("/me/form-options"), staleTime: 60 * 60_000 });
  const overview = useQuery({ queryKey: ["overview"], queryFn: () => api<Overview>("/me/overview"), enabled: !sourceId && !asAdmin });
  const existing = useQuery({ queryKey: ["my-event", sourceId], queryFn: () => api<MyEvent>(itemPath), enabled: !!sourceId, staleTime: 0 });

  const [v, setV] = useState({
    title: "", description: "", start_date: "", start_time: "", end_date: "", end_time: "",
    recurrence: "none", recurrence_until: "", location_name: "", address: "", price_info: "",
  });
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [isFree, setIsFree] = useState(true);
  const [rights, setRights] = useState(false);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [loaded, setLoaded] = useState(false);

  // Fill the form once with its starting values.
  if (!loaded && sourceId && existing.data && !existing.isFetching) {
    const e = existing.data;
    const s = split(e.start), en = split(e.end);
    const dates = copy
      ? { start_date: "", end_date: "", recurrence: "none", recurrence_until: "" }
      : { start_date: s.date, end_date: en.date, recurrence: e.recurrence, recurrence_until: e.recurrence_until ?? "" };
    setV({ title: e.title, description: e.description_text, start_time: s.time, end_time: copy ? "" : en.time, ...dates,
      location_name: e.location_name, address: e.address ?? "", price_info: e.price_info ?? "" });
    setCategoryId(e.category_id);
    setIsFree(e.is_free);
    setLoaded(true);
  } else if (!loaded && !sourceId && overview.data) {
    // New event: the organisation's own place as a starting point (like the website).
    const org = overview.data.organization;
    setV((s) => ({ ...s, location_name: org?.name ?? "", address: org?.address ?? "" }));
    setLoaded(true);
  }
  const release = useUnsavedGuard(JSON.stringify([v, categoryId, isFree, image?.uri, removeImage]), loaded);

  const pending = options.isPending || (sourceId ? existing.isPending : overview.isPending);
  if (pending || (!loaded && !existing.error && !overview.error)) return <Loading />;
  const failed = options.error ?? existing.error ?? overview.error;
  if (!options.data || (failed && !loaded)) return <ErrorState error={failed} onRetry={() => { void options.refetch(); void existing.refetch(); void overview.refetch(); }} />;
  const opts = options.data;
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFields({});
    const res = await submitForm<SaveResult<MyEvent>>(editing ? itemPath : "/me/events", editing ? "PUT" : "POST", {
      ...v, category_id: categoryId, is_free: isFree, remove_image: removeImage, rights_confirmed: rights,
    }, { image });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: asAdmin ? ["admin"] : ["overview"] });
    queryClient.removeQueries({ queryKey: ["my-event", id] });
    release();
    toast(res.data.message);
    goBack(asAdmin ? "/admin" : "/dashboard");
  };

  const remove = () => {
    const go = async () => {
      try {
        await api(itemPath, { method: "DELETE" });
        release();
        await queryClient.invalidateQueries({ queryKey: asAdmin ? ["admin"] : ["overview"] });
        goBack(asAdmin ? "/admin" : "/dashboard");
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t.errors.generic);
      }
    };
    if (Platform.OS === "web") return void go();
    Alert.alert(t.forms.delete, t.dashboard.deleteConfirm(v.title), [
      { text: t.forms.cancel, style: "cancel" },
      { text: t.forms.delete, style: "destructive", onPress: () => void go() },
    ]);
  };

  return (
    <FormScreen error={error}>
      <Stack.Screen options={{ title: editing ? t.dashboard.editEvent : t.dashboard.newEvent }} />
      {copy ? <Notice kind="info" message={t.dashboard.copyHint} /> : null}
      <TextField label={t.fields.title} value={v.title} onChangeText={set("title")} error={fields.title} />
      <ChoiceChips label={t.fields.category} options={opts.categories.map((c) => ({ value: c.id, label: c.name }))}
        value={categoryId} onChange={setCategoryId} error={fields.category_id} />
      <TextField label={t.fields.description} value={v.description} onChangeText={set("description")} error={fields.description} multiline />

      <Row>
        <DateTimeField label={t.fields.startDate} mode="date" value={v.start_date} onChange={set("start_date")} error={fields.start_date} />
        <DateTimeField label={t.fields.startTime} mode="time" value={v.start_time} onChange={set("start_time")} error={fields.start_time} />
      </Row>
      <Row>
        <DateTimeField label={t.fields.endDate} mode="date" value={v.end_date} onChange={set("end_date")} error={fields.end_date} optional placeholder={t.forms.optional} />
        <DateTimeField label={t.fields.endTime} mode="time" value={v.end_time} onChange={set("end_time")} error={fields.end_time} optional placeholder={t.forms.optional} />
      </Row>

      <ChoiceChips label={t.fields.recurrence} options={opts.recurrence} value={v.recurrence} onChange={set("recurrence")} error={fields.recurrence} />
      {v.recurrence !== "none" ? (
        <DateTimeField label={t.fields.recurrenceUntil} mode="date" value={v.recurrence_until} onChange={set("recurrence_until")}
          error={fields.recurrence_until} optional placeholder={t.forms.optional} />
      ) : null}

      <TextField label={t.fields.location} value={v.location_name} onChangeText={set("location_name")} error={fields.location_name} />
      <TextField label={t.fields.address} value={v.address} onChangeText={set("address")} error={fields.address} />
      <SwitchRow label={t.fields.isFree} value={isFree} onChange={setIsFree} error={fields.is_free} />
      <TextField label={t.fields.priceInfo} value={v.price_info} onChangeText={set("price_info")} error={fields.price_info} placeholder={t.forms.optional} />
      <ImageField label={t.fields.image} currentUrl={editing ? existing.data?.image?.url : null} picked={image} onPick={setImage}
        removed={removeImage} onRemove={setRemoveImage} error={fields.image} />

      {!asAdmin ? <SwitchRow label={opts.rights_label} value={rights} onChange={setRights} error={fields.rights_confirmed} /> : null}
      {!asAdmin ? <AppText variant="small" muted>{opts.review_note}</AppText> : null}
      <Button title={asAdmin ? t.forms.save : t.forms.submit} onPress={submit} loading={busy} />
      {editing ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
        {!asAdmin ? <SmallButton icon="copy" label={t.dashboard.copyEvent} onPress={() => router.replace({ pathname: "/dashboard/event", params: { copy: id } })} /> : null}
        <SmallButton icon="trash-2" label={t.forms.delete} onPress={remove} danger /></View> : null}
    </FormScreen>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", gap: space.md }}>{Array.isArray(children) ? children.map((c, i) => <View key={i} style={{ flex: 1 }}>{c}</View>) : children}</View>;
}
