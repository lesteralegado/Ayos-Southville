export function PublicationLocation({ latitude, longitude, locale }: {
  latitude: string; longitude: string; locale: "en" | "fil";
}) {
  const fil = locale === "fil";
  if (!latitude || !longitude) return <p>{fil ? "Palatandaan lamang ang ilalathala. Walang napiling pin." : "Only the landmark will be published. No issue pin was selected."}</p>;
  return <fieldset>
    <legend>{fil ? "Pampublikong lokasyon" : "Public location"}</legend>
    <p>{fil ? "Pin ng problemang pinili ng residente" : "Issue pin selected by the resident"}: {latitude}, {longitude}</p>
    <p>{fil ? "Pribado ang mga tagubilin sa pagpasok sa bahay. Humingi ng paglilinaw sa residente kung kailangang ilipat ang pin." : "Household access instructions stay private. Ask the resident for clarification if the pin needs to move."}</p>
    <label><input type="radio" name="locationChoice" value="pin" required />{fil ? "Aprubahan ang napiling pin" : "Approve selected issue pin"}</label>
    <label><input type="radio" name="locationChoice" value="landmark" required />{fil ? "Palatandaan lamang ang ilathala" : "Publish landmark only"}</label>
  </fieldset>;
}
