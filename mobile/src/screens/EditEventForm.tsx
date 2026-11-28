import { useState } from "react";
import { View } from "react-native";
import { ErrorBox, Field, H2, Muted, Panel, PrimaryButton, SecondaryButton } from "../components/ui";
import { api, errorText } from "../lib/api";
import { DATETIME_PLACEHOLDER, parseLocalInput, toLocalInput } from "../lib/datetime";
import { C } from "../theme";

export type EditableEvent = {
  id: number;
  title: string;
  description?: string | null;
  venueName?: string;
  venueAddress?: string;
  startTime: string;
  endTime?: string;
  capacity?: number;
};

export default function EditEventForm({ event, onCancel, onSaved }: { event: EditableEvent; onCancel: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description ?? "");
  const [venueName, setVenueName] = useState(event.venueName ?? "");
  const [venueAddress, setVenueAddress] = useState(event.venueAddress ?? "");
  const [startTime, setStartTime] = useState(toLocalInput(event.startTime));
  const [endTime, setEndTime] = useState(toLocalInput(event.endTime));
  const [capacity, setCapacity] = useState(String(event.capacity ?? ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setError("");
    const start = parseLocalInput(startTime);
    const end = parseLocalInput(endTime);
    if (!title.trim() || !venueName.trim() || !venueAddress.trim()) {
      setError("Title, venue and address are required.");
      return;
    }
    if (!start || !end) {
      setError(`Use the date format ${DATETIME_PLACEHOLDER}.`);
      return;
    }
    if (end <= start) {
      setError("The end time must be after the start time.");
      return;
    }
    setSaving(true);
    try {
      await api(`/events/${event.id}`, {
        method: "PATCH",
        body: {
          title: title.trim(),
          description: description.trim() || null,
          venueName: venueName.trim(),
          venueAddress: venueAddress.trim(),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          capacity: Number(capacity),
        },
      });
      onSaved();
    } catch (err) {
      setError(errorText(err, "Could not save the event."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel style={{ borderColor: C.ink }}>
      <H2>Edit “{event.title}”</H2>
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={255} />
      <Field label="Description" multiline value={description} onChangeText={setDescription} />
      <Field label="Venue" value={venueName} onChangeText={setVenueName} />
      <Field label="Address" value={venueAddress} onChangeText={setVenueAddress} />
      <Field label="Starts" value={startTime} onChangeText={setStartTime} placeholder={DATETIME_PLACEHOLDER} autoCapitalize="none" />
      <Field label="Ends" value={endTime} onChangeText={setEndTime} placeholder={DATETIME_PLACEHOLDER} autoCapitalize="none" />
      <Field label="Capacity" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" />
      <Muted style={{ fontSize: 13, marginTop: 8 }}>
        Capacity cannot go below the tickets already allocated. Ticket types are not editable after creation.
      </Muted>
      {error ? <ErrorBox>{error}</ErrorBox> : null}
      <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
        <PrimaryButton disabled={saving} onPress={save} label={saving ? "Saving..." : "Save changes"} />
        <SecondaryButton onPress={onCancel} label="Cancel" />
      </View>
    </Panel>
  );
}
