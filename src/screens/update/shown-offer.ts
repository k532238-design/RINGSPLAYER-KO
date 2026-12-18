// The later release Check now or the daily check found, or null (docs/architecture.md, Update check): Settings' Updates page and the category list's line read it.
import { useStore } from "zustand";

import { RELEASE_UPDATES_DISABLED } from "../../ui/update/fork";
import { offerOf, updateStore } from "../../ui/update/offer";
import { APP_VERSION, useUpdateOffer } from "./offer";

export function useShownOffer(): string | null {
  // The offer stays here after the ribbon is closed (src/ui/update/offer.ts). Check now's answer shows its offer even with the switch off: the player asked.
  // The Korean fork build never checks upstream releases (src/ui/update/fork.ts), so a row left in user.db shows nothing either.
  const asked = useStore(updateStore, (state) => (state.manual === "answered" && !RELEASE_UPDATES_DISABLED ? offerOf(state.stored, APP_VERSION, true) : null));
  return useUpdateOffer() ?? asked;
}
