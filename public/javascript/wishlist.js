async function toggleWishlist(listingId) {
  try {
    const response = await fetch(`/listings/${listingId}/wishlist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    // if the user isn't logged in, the middleware might redirect.
    // fetch follows redirects, so we check if the final URL is the login page.
    if (response.redirected) {
      window.location.href = "/login";
      return;
    }

    const result = await response.json();

    if (!result.success) {
      // if user isn't logged in, fetch might fail or redirect
      alert("Something went wrong. Please try again.");
      // reset the checkbox visually if the DB update failed
      document.getElementById("wishlist-check").checked =
        !document.getElementById("wishlist-check").checked;
    }
  } catch (err) {
    console.error("Wishlist Error:", err);
    // reset checkbox if network error occurs
    document.getElementById("wishlist-check").checked =
      !document.getElementById("wishlist-check").checked;
  }
}
