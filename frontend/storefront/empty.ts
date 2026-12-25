/** Empty Saved and Cart states. Images are transparent PNGs in public/store. */
export const emptySaved = {
  image: "/store/empty-saved.png",
  title: "Nothing saved yet",
  action: "Browse products",
} as const;

export const emptyCart = {
  image: "/store/empty-cart.png",
  title: "Your cart is empty",
  action: "Back to shop",
} as const;
