import { setConfig } from "frappe-ui";
import { createApp } from "vue";
import App from "./App.vue";
import { showServerMessages } from "./api/messages";
import { router } from "./router";
import { loadSession } from "./session";
import "./style.css";
import { __ } from "./translate";

setConfig("serverMessagesHandler", showServerMessages);

// The router and the navigation read the session, so it is loaded before they start.
await loadSession();

const app = createApp(App);
app.config.globalProperties.__ = __;
app.use(router).mount("#app");
