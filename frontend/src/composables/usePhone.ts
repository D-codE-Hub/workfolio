/** Whether the screen is a phone's. A phone held sideways is wide but low, so turning it does not change the layout.
 * `data-phone` tells the styles the same: the variant `phone:` in tailwind.config.js, and phone.css. */
import { ref, watch } from "vue";

const QUERY = "(max-width: 767px), (max-height: 500px) and (pointer: coarse)";

const media = window.matchMedia(QUERY);

export const isPhone = ref(media.matches);

media.addEventListener("change", ({ matches }) => (isPhone.value = matches));
watch(isPhone, (on) => document.documentElement.toggleAttribute("data-phone", on), {
	immediate: true,
	flush: "sync",
});
