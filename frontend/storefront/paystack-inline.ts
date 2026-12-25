export type PaystackPop = {
  setup: (opts: {
    key: string;
    email: string;
    amount: number;
    currency?: string;
    ref: string;
    subaccount?: string;
    bearer?: string;
    metadata?: Record<string, string>;
    callback: (response: { reference: string }) => void;
    onClose: () => void;
  }) => { openIframe: () => void };
};

export function loadPaystack() {
  return new Promise<PaystackPop>((resolve, reject) => {
    const existing = (window as Window & { PaystackPop?: PaystackPop }).PaystackPop;
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => {
      const pop = (window as Window & { PaystackPop?: PaystackPop }).PaystackPop;
      if (pop) resolve(pop);
      else reject(new Error("Could not load Paystack"));
    };
    script.onerror = () => reject(new Error("Could not load Paystack"));
    document.head.appendChild(script);
  });
}
