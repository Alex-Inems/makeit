const PHOTOS = {
  fashion: "/landing/hero-fashion.jpg",
  portrait: "/landing/avatar-ada.jpg",
  dress: "/landing/product-dress.jpg",
  tote: "/store/canvas-tote.jpg",
  beauty: "/landing/look-beauty.jpg",
  boutique: "/landing/hero-boutique.jpg",
  ankara: "/store/ankara-day-dress.jpg",
  shop: "/landing/look-shop.jpg",
};

function Product({ src, title, price }: { src: string; title: string; price: string }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-md bg-white shadow-sm">
      <img src={src} alt="" className="h-12 w-full object-cover" />
      <p className="truncate px-1.5 pt-1 text-[8px] font-medium text-[#1d2433]">{title}</p>
      <p className="px-1.5 pb-1 text-[8px] text-[#667085]">{price}</p>
    </div>
  );
}

export function TemplateThumb({ id, name }: { id: string; name: string }) {
  if (id === "orisis") {
    return (
      <div className="flex h-full flex-col bg-black px-2 py-2 text-white">
        <div className="flex items-center justify-between text-[8px]">
          <span className="italic">DK</span>
          <span>≡</span>
        </div>
        <p className="mt-3 text-center text-[7px] tracking-[0.2em]">{name.toUpperCase()}</p>
        <p className="mt-1 text-center text-[11px] font-black leading-tight">Work. Write. Live.</p>
        <span className="mx-auto mt-2 rounded-full bg-white px-2 py-0.5 text-[7px] text-black">Read the letters</span>
      </div>
    );
  }
  if (id === "ukema") {
    return (
      <div className="flex h-full flex-col bg-white px-2 py-2 text-[#1c1917]">
        <p className="text-[11px] font-semibold">Hey friends</p>
        <p className="text-[8px] text-[#78716c]">{name}</p>
        <div className="mt-2 grid grid-cols-[1fr_42px] gap-1">
          <div className="rounded bg-[#f6f5f3] p-1 text-[7px]">Start here</div>
          <img src={PHOTOS.portrait} alt="" className="h-10 w-full rounded object-cover" />
        </div>
        <div className="mt-1 grid flex-1 grid-cols-2 gap-1">
          <div className="rounded bg-[#f6f5f3]" />
          <div className="rounded bg-[#1c1917]" />
        </div>
      </div>
    );
  }
  if (id === "kyau") {
    return (
      <div className="flex h-full flex-col bg-[#121826] text-white">
        <div className="flex items-center justify-between px-3 py-2 text-[8px] text-white/70">
          <span>{name} Store</span>
          <span>NGN</span>
        </div>
        <div className="flex items-center gap-3 px-3 pb-2">
          <img src={PHOTOS.portrait} alt="" className="h-12 w-12 rounded-full object-cover" />
          <div>
            <p className="text-[11px] font-semibold">{name} Store</p>
            <p className="text-[8px] text-white/60">Featured products, courses, and more</p>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-1.5 bg-[#0d121c] p-2">
          <Product src={PHOTOS.dress} title="Ankara dress" price="₦12,500" />
          <Product src={PHOTOS.tote} title="Canvas tote" price="₦6,500" />
          <Product src={PHOTOS.beauty} title="Glow kit" price="₦8,000" />
        </div>
      </div>
    );
  }

  if (id === "firi") {
    return (
      <div className="flex h-full flex-col bg-[#f7f1e8]">
        <div className="flex items-center justify-between px-3 py-2 text-[8px] text-[#8a8175]">
          <span>{name}</span>
          <span>Cart</span>
        </div>
        <div className="mx-3 flex gap-2 rounded-xl bg-white p-2">
          <img src={PHOTOS.portrait} alt="" className="h-14 w-14 rounded-lg object-cover" />
          <div>
            <p className="text-[11px] font-semibold text-[#1d2433]">{name} Store</p>
            <p className="text-[8px] text-[#667085]">Handmade goods, ready to ship</p>
          </div>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-3 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.fashion} title="Studio set" price="₦15,000" />
          <Product src={PHOTOS.tote} title="Market bag" price="₦6,500" />
          <Product src={PHOTOS.dress} title="Day dress" price="₦12,500" />
        </div>
      </div>
    );
  }

  if (id === "asana") {
    return (
      <div className="flex h-full flex-col bg-[#16121f] text-white">
        <div className="px-3 pt-2 text-[8px] text-white/60">{name}</div>
        <div className="mx-3 mt-1 flex items-center gap-2 rounded-full bg-[#5b4b8a] px-3 py-2 text-white">
          <img src={PHOTOS.portrait} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-[11px] font-semibold">{name} Store</p>
            <p className="text-[8px] text-white/70">Digital products and courses</p>
          </div>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-3 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.shop} title="Starter kit" price="₦5,000" />
          <Product src={PHOTOS.beauty} title="Guide pack" price="₦3,500" />
          <Product src={PHOTOS.tote} title="Bundle" price="₦9,000" />
        </div>
      </div>
    );
  }

  if (id === "onye_nkuzi") {
    return (
      <div className="flex h-full flex-col bg-[#fff8ef]">
        <div className="bg-[#c45c26] px-3 py-2 text-[10px] font-semibold text-white">{name} Classroom</div>
        <div className="flex items-center gap-2 px-3 py-2">
          <img src={PHOTOS.portrait} alt="" className="h-10 w-10 rounded-full object-cover" />
          <p className="text-[11px] font-semibold text-[#1d2433]">Learn with {name}</p>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.shop} title="Beginner course" price="₦20,000" />
          <Product src={PHOTOS.boutique} title="Live class" price="₦8,000" />
        </div>
      </div>
    );
  }

  if (id === "otutuoma") {
    return (
      <div className="flex h-full flex-col bg-[#fff4ea]">
        <div className="px-3 py-2 text-[11px] font-semibold text-[#d9480f]">{name}</div>
        <img src={PHOTOS.beauty} alt="" className="mx-3 h-16 rounded-xl object-cover" />
        <div className="mt-2 grid flex-1 grid-cols-3 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.dress} title="Look 01" price="₦12,500" />
          <Product src={PHOTOS.ankara} title="Look 02" price="₦14,000" />
          <Product src={PHOTOS.tote} title="Look 03" price="₦6,500" />
        </div>
      </div>
    );
  }

  if (id === "ogbaragba") {
    return (
      <div className="flex h-full flex-col bg-white">
        <div className="flex items-center justify-between border-b border-[#ece7f2] px-3 py-2 text-[9px] font-semibold">
          <span>{name}</span>
          <span className="rounded-full bg-[#1d2433] px-2 py-0.5 text-[8px] text-white">Shop</span>
        </div>
        <img src={PHOTOS.boutique} alt="" className="h-16 w-full object-cover" />
        <div className="grid flex-1 grid-cols-3 gap-1.5 p-2">
          <Product src={PHOTOS.tote} title="Everyday tote" price="₦6,500" />
          <Product src={PHOTOS.dress} title="Linen dress" price="₦12,500" />
          <Product src={PHOTOS.fashion} title="Street set" price="₦18,000" />
        </div>
      </div>
    );
  }

  if (id === "uyai") {
    return (
      <div className="flex h-full flex-col bg-[#f4efe8]">
        <p className="px-3 pt-2 text-center text-[11px] font-semibold tracking-[0.2em] text-[#1d2433]">{name.toUpperCase()}</p>
        <img src={PHOTOS.fashion} alt="" className="mx-3 mt-2 h-[4.5rem] rounded-sm object-cover" />
        <div className="mt-2 grid flex-1 grid-cols-2 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.ankara} title="Atelier piece" price="₦22,000" />
          <Product src={PHOTOS.dress} title="Evening dress" price="₦18,000" />
        </div>
      </div>
    );
  }

  if (id === "eki") {
    return (
      <div className="flex h-full flex-col bg-white">
        <div className="px-3 py-2 text-[9px] text-[#667085]">Featured Products</div>
        <div className="grid flex-1 grid-cols-2 gap-2 px-3 pb-2">
          <div className="overflow-hidden rounded-lg border border-[#ece7f2]">
            <img src={PHOTOS.beauty} alt="" className="h-16 w-full object-cover" />
            <p className="px-2 pt-1 text-[9px] font-medium">Glow bundle</p>
            <p className="px-2 pb-1 text-[8px] text-[#667085]">₦6,500</p>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#ece7f2]">
            <img src={PHOTOS.tote} alt="" className="h-16 w-full object-cover" />
            <p className="px-2 pt-1 text-[9px] font-medium">Silk body oil</p>
            <p className="px-2 pb-1 text-[8px] text-[#667085]">₦6,500</p>
          </div>
        </div>
      </div>
    );
  }

  if (id === "formrest") {
    return (
      <div className="flex h-full flex-col bg-white text-[#243e32]">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[12px] font-semibold">{name}</span>
          <span className="rounded-full bg-[#f4f3ee] px-2 py-0.5 text-[8px]">Catalog</span>
        </div>
        <div className="mx-3 overflow-hidden rounded-xl">
          <img src={PHOTOS.boutique} alt="" className="h-16 w-full object-cover" />
        </div>
        <p className="px-3 pt-2 text-[11px] font-semibold">Room for the everyday.</p>
        <div className="mt-1 grid flex-1 grid-cols-2 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.tote} title="Lounge chair" price="₦48,000" />
          <Product src={PHOTOS.shop} title="Side table" price="₦22,000" />
        </div>
      </div>
    );
  }

  if (id === "folio") {
    return (
      <div className="flex h-full flex-col bg-[#0e1116] text-[#f4efe4]">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[12px] font-semibold">Folio</span>
          <span className="rounded-full bg-[#d6ff4b] px-2 py-0.5 text-[8px] font-semibold text-[#0e1116]">Library</span>
        </div>
        <div className="mx-3 grid flex-1 grid-cols-[1.2fr_0.8fr] gap-1.5 pb-2">
          <img src={PHOTOS.shop} alt="" className="h-full min-h-20 rounded-xl object-cover" />
          <div className="rounded-xl bg-[#171b22] p-2">
            <p className="text-[8px] text-[#d6ff4b]">Overview</p>
            <p className="mt-1 text-[10px] font-semibold">Starter kit</p>
            <p className="text-[8px] text-[#9a9386]">PDF · instant</p>
            <p className="mt-2 text-[8px]">★★★★★</p>
          </div>
        </div>
      </div>
    );
  }

  if (id === "akoko") {
    return (
      <div className="flex h-full flex-col bg-[#f6efe6] text-[#2a2118]">
        <div className="px-3 py-2 text-[12px] font-semibold">Akoko</div>
        <div className="mx-3 flex gap-1 text-[8px]">
          {["Mon", "Tue", "Wed", "Thu"].map((day, index) => (
            <span key={day} className={`rounded-full px-2 py-1 ${index === 2 ? "bg-[#c45c26] text-white" : "bg-white"}`}>
              {day}
            </span>
          ))}
        </div>
        <div className="mt-2 grid flex-1 grid-cols-2 gap-1.5 px-3 pb-2">
          <Product src={PHOTOS.portrait} title="Consult" price="Book" />
          <Product src={PHOTOS.boutique} title="Session" price="₦8,000" />
        </div>
      </div>
    );
  }

  if (id === "campus") {
    return (
      <div className="flex h-full flex-col bg-[#f7f3ea] text-[#1b2a4a]">
        <div className="px-3 py-2 text-[12px] font-semibold">Campus</div>
        <img src={PHOTOS.shop} alt="" className="mx-3 h-12 rounded-lg object-cover" />
        <div className="mt-2 space-y-1 px-3 text-[9px]">
          <p>01 · Welcome</p>
          <p>02 · The core lesson</p>
          <p>03 · Practice</p>
        </div>
      </div>
    );
  }

  if (id === "asiko") {
    return (
      <div className="flex h-full flex-col bg-[#111111] text-white">
        <p className="px-3 py-2 text-[8px] tracking-[0.18em] text-white/70">THE LATEST COLLECTION</p>
        <div className="grid flex-1 grid-cols-2 gap-1.5 px-3 pb-2">
          <img src={PHOTOS.fashion} alt="" className="h-full min-h-20 rounded-lg object-cover" />
          <img src={PHOTOS.ankara} alt="" className="h-full min-h-20 rounded-lg object-cover" />
        </div>
        <p className="px-3 pb-2 text-[10px] font-semibold">Best sellers</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#faf8fb]">
      <div className="flex items-center justify-between px-3 py-2 text-[8px] text-[#667085]">
        <span>{name}</span>
        <span>Cart · Account</span>
      </div>
      <div className="relative mx-3 overflow-hidden rounded-xl">
        <img src={PHOTOS.boutique} alt="" className="h-[4.5rem] w-full object-cover" />
        <p className="absolute inset-0 flex items-center justify-center bg-black/25 text-[10px] font-semibold text-white">
          New season edit
        </p>
      </div>
      <div className="mt-2 grid flex-1 grid-cols-3 gap-1.5 px-3 pb-2">
        <Product src={PHOTOS.dress} title="Studio dress" price="₦12,500" />
        <Product src={PHOTOS.tote} title="Canvas tote" price="₦6,500" />
        <Product src={PHOTOS.ankara} title="Ankara set" price="₦14,000" />
      </div>
    </div>
  );
}
