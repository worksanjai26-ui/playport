import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { codeEmail } from "./code-email";

const mail = codeEmail("012345", 10);

describe("codeEmail", () => {
  it("shows the code in the subject, the text and the HTML", () => {
    for (const part of [mail.subject, mail.text, mail.html]) expect(part).toContain("012345");
  });

  it("has no links or images, which spam filters distrust", () => {
    expect(mail.html).not.toMatch(/https?:|<a |<img/i);
  });

  it("matches the reset email pasted into Supabase", () => {
    const body = (s: string) => s.replace(/\r\n/g, "\n").split("</head>")[1].trim();
    const reset = readFileSync("supabase/templates/reset-password.html", "utf8");
    expect(body(reset)).toBe(body(codeEmail("{{ .Token }}", 60).html).replace("60 minutes", "1 hour").replace("in PlayPort to continue", "in PlayPort to set a new password"));
  });
});
