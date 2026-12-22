"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MEMBERS } from "@/lib/members";
import { MemberPicker } from "./member-picker";
import { UploadPhotos } from "./upload-photos";

/** New photos for the slideshow: credit first, then upload. */
export function FeaturedUpload() {
  const [photographer, setPhotographer] = useState<string>(MEMBERS[0].slug);
  const [client, setClient] = useState("");
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="up-photographer">Photographer</Label>
          <MemberPicker
            id="up-photographer"
            value={photographer}
            onChange={setPhotographer}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="up-client">Client</Label>
          <Input
            id="up-client"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Instagram username, no @"
            maxLength={120}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
      </div>
      <div className="mt-4">
        <UploadPhotos
          endpoint="/api/admin/featured"
          fields={{ photographer, client }}
          duplicateLabel="Already in the slideshow"
          hint="Portrait 4:5 works best; other shapes are cropped to fit. About 20 seconds a photo."
        />
      </div>
    </div>
  );
}
