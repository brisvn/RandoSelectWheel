# Pick & Spin

A small, responsive spin-the-wheel app. Add choices with optional photos, spin to pick one, and keep your lineup saved in this browser.

## Use it

Open `index.html` in a browser. Add a name, optionally choose an image or paste one with Ctrl+V (⌘V on Mac), and select **Add to wheel**. Add at least two choices to spin. Remove individual choices or clear the lineup when you like. Select **Hide choices** to expand the wheel to fill the window; select **Show choices** to bring the editor back.

Choices and image thumbnails are saved in this browser's local storage. To share them, open the hosted site, select **Create share link**, then copy the link. With the default configuration, names and small image thumbnails are included in the link itself and are not uploaded; large wheels may exceed the link-size limit. If optional Supabase short links are configured, creating a link uploads those names and thumbnails. Anyone with a link can see its contents. Sharing requires an HTTP(S) URL rather than opening the local file directly.

## Optional short links with Supabase

Short links require a Supabase project. Run `supabase/share-schema.sql` in that project's SQL Editor, then add the project URL and **publishable** key to `share-config.js`. Never add a secret key, service-role key, access token, or database password to the app. After deploying the updated configuration, creating a share link uploads the choices and image thumbnails to that Supabase project; anyone with the link can view them. Old links continue to work. Until configured, the existing long-link behavior remains available.

The SQL exposes anonymous create and lookup functions. IDs are random and the underlying table cannot be listed or modified by anonymous clients, but this is not authenticated private storage: anyone with an ID can retrieve that wheel. Anonymous creation can be abused to consume storage or quota. Set up rate limiting and usage monitoring before enabling this on a public site. Shared entries are not automatically deleted; manage retention and deletion in the Supabase project. Supabase service limits and availability apply.

Opening a share link displays that wheel without replacing any choices already saved in the recipient's browser. Changes to a shared wheel stay in the current view until **Save this wheel** is selected; saving replaces the recipient's saved choices after confirmation. **My saved choices** returns to the recipient's previous wheel.

## Publish on GitHub Pages

This static site has no build step or server. To publish from this repository:

1. Push the project to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and `/ (root)`, then save.
5. Once the Pages build completes, GitHub will show the live site URL in the Pages settings.

Alternatively, use the included GitHub Actions workflow to deploy Pages directly from the repository. Enable GitHub Pages with **GitHub Actions** as the build and deployment source in repository settings.
