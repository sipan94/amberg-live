/** Create / edit / delete an offer. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, View } from "react-native";

import { DateTimeField, ImageField, SmallButton, SwitchRow, TextField } from "@/components/form";
import { FormScreen } from "@/components/FormScreen";
import { AppText, Button, ErrorState, Loading } from "@/components/ui";
import { t } from "@/i18n/de";
import { api, ApiError } from "@/lib/api";
import { useUnsavedGuard } from "@/lib/guard";
import { goBack } from "@/lib/nav";
import { toast } from "@/lib/toast";
import { FieldErrors, PickedImage, submitForm } from "@/lib/forms";
import type { FormOptions, MyOffer, SaveResult } from "@/lib/types";
import { space } from "@/theme";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function OfferFormScreen() {
  const { id, admin } = useLocalSearchParams<{ id?: string; admin?: string }>();
  const editing = !!id;
  const asAdmin = admin === "1";
  const itemPath = asAdmin ? `/admin/offer/${id}` : `/me/offers/${id}`;
  const queryClient = useQueryClient();
  const options = useQuery({ queryKey: ["form-options"], queryFn: () => api<FormOptions>("/me/form-options"), staleTime: 60 * 60_000 });
  const existing = useQuery({ queryKey: ["my-offer", id], queryFn: () => api<MyOffer>(itemPath), enabled: editing, staleTime: 0 });

  const [v, setV] = useState({ title: "", description: "", valid_from: today(), valid_until: "" });
  const [rights, setRights] = useState(false);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [loaded, setLoaded] = useState(false);

  // Fill the form once with its starting values.
  if (!loaded && !editing) setLoaded(true);
  if (!loaded && existing.data && !existing.isFetching) {
    const o = existing.data;
    setV({ title: o.title, description: o.description_text, valid_from: o.valid_from, valid_until: o.valid_until ?? "" });
    setLoaded(true);
  }
  const release = useUnsavedGuard(JSON.stringify([v, image?.uri, removeImage]), loaded);

  if (options.isPending || (!loaded && !existing.error)) return <Loading />;
  const failed = options.error ?? existing.error;
  if (!options.data || (failed && !loaded)) return <ErrorState error={failed} onRetry={() => { void options.refetch(); void existing.refetch(); }} />;
  const opts = options.data;
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFields({});
    const res = await submitForm<SaveResult<MyOffer>>(editing ? itemPath : "/me/offers", editing ? "PUT" : "POST", {
      ...v, remove_image: removeImage, rights_confirmed: rights,
    }, { image });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: asAdmin ? ["admin"] : ["overview"] });
    queryClient.removeQueries({ queryKey: ["my-offer", id] });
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
      <Stack.Screen options={{ title: editing ? t.dashboard.editOffer : t.dashboard.newOffer }} />
      <TextField label={t.fields.title} value={v.title} onChangeText={set("title")} error={fields.title} />
      <TextField label={t.fields.description} value={v.description} onChangeText={set("description")} error={fields.description} multiline />
      <View style={{ flexDirection: "row", gap: space.md }}>
        <View style={{ flex: 1 }}>
          <DateTimeField label={t.fields.validFrom} mode="date" value={v.valid_from} onChange={set("valid_from")} error={fields.valid_from} />
        </View>
        <View style={{ flex: 1 }}>
          <DateTimeField label={t.fields.validUntil} mode="date" value={v.valid_until} onChange={set("valid_until")} error={fields.valid_until} optional placeholder={t.forms.optional} />
        </View>
      </View>
      <ImageField label={t.fields.image} currentUrl={existing.data?.image?.url} picked={image} onPick={setImage}
        removed={removeImage} onRemove={setRemoveImage} error={fields.image} />
      {!asAdmin ? <SwitchRow label={opts.rights_label} value={rights} onChange={setRights} error={fields.rights_confirmed} /> : null}
      {!asAdmin ? <AppText variant="small" muted>{opts.review_note}</AppText> : null}
      <Button title={asAdmin ? t.forms.save : t.forms.submit} onPress={submit} loading={busy} />
      {editing ? <View style={{ alignItems: "flex-start" }}><SmallButton icon="trash-2" label={t.forms.delete} onPress={remove} danger /></View> : null}
    </FormScreen>
  );
}
