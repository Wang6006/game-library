"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { ImageUp, Link2, Plus, Save, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { SECTION_TYPES } from "@/lib/constants";
import { uploadGameCover } from "@/lib/data";
import type { Friend, GameFormValues } from "@/lib/types";
import { gameSchema } from "@/lib/validation";

const emptyLink = () => ({ label: "", url: "" });

const emptySection = () => ({
  name: "Base Game",
  version: "",
  size_gb: "",
  description: "",
  notes: "",
  links: [emptyLink()],
});

export const defaultGameFormValues: GameFormValues = {
  name: "",
  version: "",
  description: "",
  rating: "",
  cover_image_url: "",
  sections: [],
  played_friend_ids: [],
};

function FieldErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

function SectionEditor({ index, control, register, setValue, errors, onRemove }: {
  index: number;
  control: Control<GameFormValues>;
  register: UseFormRegister<GameFormValues>;
  setValue: UseFormSetValue<GameFormValues>;
  errors: FieldErrors<GameFormValues>;
  onRemove: () => void;
}) {
  const { fields: linkFields, append: appendLink, remove: removeLink } = useFieldArray({
    control,
    name: `sections.${index}.links`,
  });

  const sectionName = useWatch({
    control,
    name: `sections.${index}.name`,
  });

  const isPreset = SECTION_TYPES.includes(sectionName as (typeof SECTION_TYPES)[number]);
  const selectValue = isPreset ? sectionName : "__custom__";
  const sectionErrors = errors.sections?.[index];

  return (
    <Card className="border-primary/15 bg-card/80">
      <CardHeader className="flex-row items-center justify-between gap-4">
        <CardTitle className="text-lg">Download section {index + 1}</CardTitle>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
          <Trash2 /> Remove section
        </Button>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-5 md:grid-cols-[1.2fr_0.65fr_0.45fr]">
          <div className="space-y-2">
            <Label>Section name</Label>

            <Select value={selectValue} onValueChange={(value: string) => setValue(`sections.${index}.name`, value === "__custom__" ? "" : value, { shouldDirty: true, shouldValidate: true })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a section type" />
              </SelectTrigger>

              <SelectContent>
                {SECTION_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
                <SelectItem value="__custom__">Custom section name</SelectItem>
              </SelectContent>
            </Select>

            {selectValue === "__custom__" ? (
              <Input placeholder="Custom section name" {...register(`sections.${index}.name`)} aria-invalid={Boolean(sectionErrors?.name)} />
            ) : (
              <input type="hidden" {...register(`sections.${index}.name`)} />
            )}

            <FieldErrorText message={sectionErrors?.name?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`section-${index}-version`}>Version</Label>
            <Input id={`section-${index}-version`} placeholder="Optional version" {...register(`sections.${index}.version`)} aria-invalid={Boolean(sectionErrors?.version)} />
            <FieldErrorText message={sectionErrors?.version?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`section-${index}-size`}>Size (GB)</Label>
            <Input id={`section-${index}-size`} type="number" min="0" step="0.01" inputMode="decimal" placeholder="64.5" {...register(`sections.${index}.size_gb`)} aria-invalid={Boolean(sectionErrors?.size_gb)} />
            <FieldErrorText message={sectionErrors?.size_gb?.message} />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`section-${index}-description`}>Description</Label>
            <Textarea id={`section-${index}-description`} placeholder="Optional description" {...register(`sections.${index}.description`)} aria-invalid={Boolean(sectionErrors?.description)} />
            <FieldErrorText message={sectionErrors?.description?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`section-${index}-notes`}>Notes</Label>
            <Textarea id={`section-${index}-notes`} placeholder="Install notes, passwords, compatibility details…" {...register(`sections.${index}.notes`)} aria-invalid={Boolean(sectionErrors?.notes)} />
            <FieldErrorText message={sectionErrors?.notes?.message} />
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-medium">Download links</h3>
              <p className="text-sm text-muted-foreground">Add a label and a full Google Drive or other download URL.</p>
            </div>

            <Button type="button" size="sm" variant="outline" onClick={() => appendLink(emptyLink())}>
              <Plus /> Add link
            </Button>
          </div>

          {linkFields.length === 0 ? (
            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              This section needs at least one download link.
            </div>
          ) : null}

          {linkFields.map((linkField, linkIndex) => {
            const linkErrors = sectionErrors?.links?.[linkIndex];

            return (
              <div key={linkField.id} className="grid gap-3 rounded-lg border bg-background/70 p-4 md:grid-cols-[0.8fr_1.7fr_auto] md:items-start">
                <div className="space-y-2">
                  <Label htmlFor={`section-${index}-link-${linkIndex}-label`}>Link label</Label>
                  <Input id={`section-${index}-link-${linkIndex}-label`} placeholder="Main Google Drive" {...register(`sections.${index}.links.${linkIndex}.label`)} aria-invalid={Boolean(linkErrors?.label)} />
                  <FieldErrorText message={linkErrors?.label?.message} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`section-${index}-link-${linkIndex}-url`}>URL</Label>
                  <Input id={`section-${index}-link-${linkIndex}-url`} type="url" placeholder="https://drive.google.com/..." {...register(`sections.${index}.links.${linkIndex}.url`)} aria-invalid={Boolean(linkErrors?.url)} />
                  <FieldErrorText message={linkErrors?.url?.message} />
                </div>

                <Button type="button" variant="ghost" size="icon" className="mt-7" onClick={() => removeLink(linkIndex)} aria-label={`Remove link ${linkIndex + 1}`}>
                  <Trash2 />
                </Button>
              </div>
            );
          })}

          <FieldErrorText message={typeof sectionErrors?.links?.message === "string" ? sectionErrors.links.message : undefined} />
        </div>
      </CardContent>
    </Card>
  );
}

export function GameForm({ friends, initialValues = defaultGameFormValues, submitLabel, disabled = false, onSubmit }: {
  friends: Friend[];
  initialValues?: GameFormValues;
  submitLabel: string;
  disabled?: boolean;
  onSubmit: (values: GameFormValues) => Promise<void>;
}) {
  const [submitting, setSubmitting] = React.useState(false);
  const [uploadingCover, setUploadingCover] = React.useState(false);
  const [coverFile, setCoverFile] = React.useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = React.useState<string | null>(null);

  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useForm<GameFormValues>({
    resolver: zodResolver(gameSchema),
    defaultValues: initialValues,
  });

  const { fields: sectionFields, append: appendSection, remove: removeSection } = useFieldArray({
    control,
    name: "sections",
  });

  const coverImageUrl = watch("cover_image_url");

  React.useEffect(() => {
    if (!coverFile) {
      setCoverPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(coverFile);
    setCoverPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [coverFile]);

  const submit = handleSubmit(async (values) => {
    setSubmitting(true);

    try {
      let finalValues = values;

      if (coverFile) {
        setUploadingCover(true);
        const uploadedUrl = await uploadGameCover(coverFile);
        setValue("cover_image_url", uploadedUrl, { shouldDirty: true, shouldValidate: true });
        finalValues = { ...values, cover_image_url: uploadedUrl };
      }

      await onSubmit(finalValues);
    } finally {
      setUploadingCover(false);
      setSubmitting(false);
    }
  });

  const previewSource = coverPreviewUrl ?? (coverImageUrl && /^https?:\/\//i.test(coverImageUrl) ? coverImageUrl : null);

  return (
    <form onSubmit={submit} className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Game information</CardTitle>
          <CardDescription>Only the game name is required. Version, description, rating, cover, downloads, and played statuses can be added later.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-5 md:grid-cols-[1.5fr_0.5fr]">
            <div className="space-y-2">
              <Label htmlFor="name">Game name</Label>
              <Input id="name" placeholder="Elden Ring" {...register("name")} aria-invalid={Boolean(errors.name)} />
              <FieldErrorText message={errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="version">Version</Label>
              <Input id="version" placeholder="1.16" {...register("version")} aria-invalid={Boolean(errors.version)} />
              <FieldErrorText message={errors.version?.message} />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" className="min-h-32" placeholder="Open-world action RPG." {...register("description")} aria-invalid={Boolean(errors.description)} />
              <FieldErrorText message={errors.description?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rating">Community rating</Label>
              <Textarea id="rating" className="min-h-32" placeholder="9/10 — Great combat and exploration." {...register("rating")} aria-invalid={Boolean(errors.rating)} />
              <p className="text-xs text-muted-foreground">One shared text box that anyone in the group can update.</p>
              <FieldErrorText message={errors.rating?.message} />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-[1fr_16rem]">
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="cover-file">Upload cover image</Label>
                <Input id="cover-file" type="file" accept="image/jpeg,image/png,image/webp" disabled={submitting} onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} />
                <p className="text-xs text-muted-foreground">JPG, PNG, or WebP. Maximum size: 5 MB. An uploaded file overrides the URL below.</p>

                {coverFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{coverFile.name}</p>
                      <p className="text-xs text-muted-foreground">{(coverFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>

                    <Button type="button" size="sm" variant="ghost" disabled={submitting} onClick={() => setCoverFile(null)}>
                      <X /> Clear
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="cover_image_url">Cover image URL</Label>
                <Input id="cover_image_url" type="url" placeholder="https://example.com/cover.jpg" {...register("cover_image_url")} aria-invalid={Boolean(errors.cover_image_url)} />
                <p className="text-xs text-muted-foreground">You may still use an external image URL instead of uploading a file.</p>
                <FieldErrorText message={errors.cover_image_url?.message} />
              </div>
            </div>

            <div className="aspect-[16/9] overflow-hidden rounded-lg border bg-muted">
              {previewSource ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewSource} alt="Cover preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-muted-foreground">
                  <ImageUp className="size-7" />
                  Cover preview
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Download sections</h2>
            <p className="text-sm text-muted-foreground">Organize base files, DLC, patches, mods, tools, and custom groups.</p>
          </div>

          <Button type="button" variant="outline" onClick={() => appendSection(emptySection())}>
            <Plus /> Add section
          </Button>
        </div>

        {sectionFields.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card/60 p-8 text-center">
            <Link2 className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="font-medium">No download sections</p>
            <p className="mt-1 text-sm text-muted-foreground">A game may be saved without downloads, or you can add a section now.</p>
          </div>
        ) : null}

        {sectionFields.map((section, index) => (
          <SectionEditor key={section.id} index={index} control={control} register={register} setValue={setValue} errors={errors} onRemove={() => removeSection(index)} />
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Played by</CardTitle>
          <p className="text-sm text-muted-foreground">Only active friends are shown.</p>
        </CardHeader>

        <CardContent>
          {friends.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active friends. Add or activate friends on the Friends page.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {friends.map((friend) => (
                <Controller
                  key={friend.id}
                  control={control}
                  name="played_friend_ids"
                  render={({ field }: { field: { value: string[]; onChange: (value: string[]) => void } }) => {
                    const checked = field.value.includes(friend.id);

                    return (
                      <label className="flex items-center gap-3 rounded-lg border bg-background p-3 text-sm font-medium">
                        <Checkbox checked={checked} onCheckedChange={(next: boolean | "indeterminate") => field.onChange(next ? [...field.value, friend.id] : field.value.filter((id: string) => id !== friend.id))} />
                        {friend.username}
                      </label>
                    );
                  }}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-4 z-20 flex justify-end rounded-xl border bg-background/90 p-4 shadow-lg backdrop-blur">
        <Button type="submit" size="lg" disabled={disabled || submitting || uploadingCover}>
          <Save /> {uploadingCover ? "Uploading image…" : submitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}