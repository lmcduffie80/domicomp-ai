// Installed apps below minVersion are blocked behind an "Update required" screen.
// Only raise minVersion after that version is live on the App Store, or users will be locked out.
const IOS = {
  minVersion: "1.0.2",
  storeUrl: "https://apps.apple.com/app/id6838862265",
};

export function GET() {
  return Response.json({ ios: IOS });
}
