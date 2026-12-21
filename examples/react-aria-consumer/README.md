# Test ComboBox in an assembled package

Run `yarn example:aria:build` and `yarn example:aria:serve` from the repository root, then open http://localhost:6101. The build resolves package imports against `npm-package/`. The demo reads a local taxonomy fixture and saves only in page memory.

1. Choose a theme, open the hazard form and submit without a selection. Check the required-field message.
2. Switch between English, French and Arabic. Check the translated labels, reading direction and validation.
3. Search for a hazard and use the arrow keys to navigate. Check that the popup inherits the Drawer theme. Escape should close the list and keep focus in the field. A second Escape should return focus to the opener.
4. Choose a hazard and save. Check the submitted taxonomy ID against [the fixture](api/hazards.json).
5. Repeat with each theme, including both Delta and Delta 2027 and ARISE. Check zoom, touch, forced colours and screen-reader announcements in the consuming application.

The example exercises scoped portal placement and layered component styles alongside unlayered host CSS. Verify the actual CSS cascade and popup accessibility again in a real host before release.
