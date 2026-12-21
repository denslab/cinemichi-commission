// Plain module (not "use client"), so Server Components get the real object.

export type WorkFormValues = {
  title: string;
  slug: string;
  kind: "commission" | "collaboration";
  client_name: string;
  summary: string;
  shot_on: string;
  place: string;
  camera: string;
  lenses: string;
  published: boolean;
};

export const EMPTY_WORK: WorkFormValues = {
  title: "",
  slug: "",
  kind: "commission",
  client_name: "",
  summary: "",
  shot_on: "",
  place: "",
  camera: "",
  lenses: "",
  published: false,
};
