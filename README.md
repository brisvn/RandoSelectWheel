# Pick & Spin

A small, responsive spin-the-wheel app. Add choices with optional photos, spin to pick one, and keep your lineup saved in this browser.

## Use it

Open `index.html` in a browser. Add a name, optionally choose an image or paste one with Ctrl+V (⌘V on Mac), and select **Add to wheel**. Add at least two choices to spin. Remove individual choices or clear the lineup when you like. Select **Hide choices** to expand the wheel to fill the window; select **Show choices** to bring the editor back.

Choices and image thumbnails are saved in this browser's local storage. To share them, open the hosted site, select **Create share link**, then copy the link. Names and small image thumbnails are included in the link itself; anyone with the link can see them. They are not uploaded to a server. Large wheels may exceed the link-size limit, and some messaging apps may not support long links. Sharing requires an HTTP(S) URL rather than opening the local file directly.

Opening a share link displays that wheel without replacing any choices already saved in the recipient's browser. Changes to a shared wheel stay in the current view until **Save this wheel** is selected; saving replaces the recipient's saved choices after confirmation. **My saved choices** returns to the recipient's previous wheel.

## Publish on GitHub Pages

This static site has no build step or server. To publish from this repository:

1. Push the project to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and `/ (root)`, then save.
5. Once the Pages build completes, GitHub will show the live site URL in the Pages settings.

Alternatively, use the included GitHub Actions workflow to deploy Pages directly from the repository. Enable GitHub Pages with **GitHub Actions** as the build and deployment source in repository settings.
