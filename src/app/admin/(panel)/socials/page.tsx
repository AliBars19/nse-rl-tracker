import { Notice } from "@/components/admin/ui";

/**
 * NSE Socials: the Instagram post maker. The editor is a self-contained browser app in
 * public/socials (documented in docs/socials.md); it uses none of the site's data. This page
 * only puts it behind the admin login, inside the admin chrome.
 */
export default function SocialsAdmin() {
  return (
    <>
      <Notice>
        Pick a format, add photos and type the text, then export a PNG. Photos and text stay in this browser: nothing is uploaded.{" "}
        <a href="/socials/index.html" target="_blank" rel="noreferrer">Open it in its own tab</a> for more room.
      </Notice>
      <iframe
        src="/socials/index.html"
        title="NSE Socials post maker"
        className="h-[calc(100dvh-260px)] min-h-[720px] w-full border border-line bg-black"
      />
    </>
  );
}
