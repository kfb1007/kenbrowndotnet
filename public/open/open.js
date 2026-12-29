// Opens a note in the Obsidian app from an ordinary https link, because mail
// services strip obsidian:// links. The note is named after the #, which the
// browser never sends to the server:
//   https://kenbrown.net/open/#vault=<vault>&file=<path, percent-encoded>
// Only obsidian://open can be built here, never an action that changes a note.
(function () {
	"use strict";

	function param(name) {
		var parts = location.hash.slice(1).split("&");
		for (var i = 0; i < parts.length; i++) {
			var eq = parts[i].indexOf("=");
			if (eq > 0 && parts[i].slice(0, eq) === name) {
				try {
					return decodeURIComponent(parts[i].slice(eq + 1));
				} catch (e) {
					return "";
				}
			}
		}
		return "";
	}

	function run() {
		var vault = param("vault");
		var file = param("file");
		if (!vault || !file) return;

		var target = "obsidian://open?vault=" + encodeURIComponent(vault) + "&file=" + encodeURIComponent(file);
		document.getElementById("name").textContent = file.split("/").pop();
		document.getElementById("status").textContent = "Opening in Obsidian. If nothing happens, use the button.";
		var go = document.getElementById("go");
		go.href = target;
		go.hidden = false;
		location.href = target;
	}

	window.addEventListener("hashchange", run);
	window.addEventListener("load", run);
})();
