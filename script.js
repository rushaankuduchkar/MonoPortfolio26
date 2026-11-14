const workCards = document.querySelectorAll(".work-card");
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const lightbox = document.querySelector(".lightbox");
const lightboxImage = document.querySelector(".lightbox-image");
const lightboxTitle = document.querySelector(".lightbox-title");
const lightboxCaption = document.querySelector(".lightbox-caption");
const lightboxClose = document.querySelector(".lightbox-close");
const albumCoverButtons = document.querySelectorAll(".album-cover-button");
const albumViewer = document.querySelector(".album-viewer");
const albumViewerTitle = document.querySelector("#album-viewer-title");
const albumViewerCount = document.querySelector(".album-viewer-count");
const albumViewerClose = document.querySelector(".album-viewer-close");
const albumPhotoGrid = document.querySelector(".album-photo-grid");
const currentYear = document.querySelector("#current-year");

const albums = [
  {
    id: "live-events",
    title: "Live Events",
    photos: [
      "assets/albums/live-events/web/DSC_0169.jpg",
      "assets/albums/live-events/web/DSC_0183.jpg",
      "assets/albums/live-events/web/DSC_3353.jpg",
      "assets/albums/live-events/web/DSC_3446.jpg",
      "assets/albums/live-events/events-dance.jpg",
      "assets/albums/live-events/events-stage.jpg",
    ],
  },
  {
    id: "nature",
    title: "Nature",
    photos: [
      "assets/albums/nature/web/DSC_6811.jpg",
      "assets/albums/nature/web/DSC_6825.jpg",
      "assets/albums/nature/web/DSC_6852.jpg",
      "assets/albums/nature/web/DSC_6863.jpg",
      "assets/albums/nature/web/DSC_6951.jpg",
      "assets/albums/nature/web/DSC_7080.jpg",
      "assets/albums/nature/web/DSC_7086.jpg",
      "assets/albums/nature/web/DSC_7089.jpg",
      "assets/albums/nature/nature-bird.jpg",
      "assets/albums/nature/nature-flight.jpg",
      "assets/albums/nature/nature-sunset.jpg",
    ],
  },
  {
    id: "objects",
    title: "Objects",
    photos: [
      "assets/albums/objects/web/DSC_3728.jpg",
      "assets/albums/objects/web/DSC_4420.jpg",
      "assets/albums/objects/objects-car.jpg",
      "assets/albums/objects/objects-glass.jpg",
    ],
  },
  {
    id: "old-city-tales",
    title: "Old City Tales",
    photos: [
      "assets/albums/old-city-tales/DSC_5061-web.jpg",
      "assets/albums/old-city-tales/web/DSC_5066.jpg",
      "assets/albums/old-city-tales/web/DSC_5074.jpg",
      "assets/albums/old-city-tales/web/DSC_5080-2.jpg",
      "assets/albums/old-city-tales/web/DSC_5110.jpg",
      "assets/albums/old-city-tales/web/DSC_5111.jpg",
    ],
  },
  {
    id: "commercial-shoot",
    title: "Commercial Shoot",
    photos: [
      "assets/albums/commercial-shoot/web/DSC_4501.jpg",
      "assets/albums/commercial-shoot/web/DSC_4549.jpg",
      "assets/albums/commercial-shoot/web/DSC_4583.jpg",
      "assets/albums/commercial-shoot/web/DSC_4587.jpg",
      "assets/albums/commercial-shoot/web/DSC_4588.jpg",
      "assets/albums/commercial-shoot/web/DSC_4594.jpg",
    ],
  },
  {
    id: "planespotting",
    title: "Planespotting",
    photos: [
      "assets/albums/planespotting/web/DSC_5211.jpg",
      "assets/albums/planespotting/web/DSC_5296.jpg",
      "assets/albums/planespotting/web/DSC_5377.jpg",
      "assets/albums/planespotting/web/DSC_5382.jpg",
      "assets/albums/planespotting/web/DSC_5453.jpg",
      "assets/albums/planespotting/web/DSC_5607.jpg",
      "assets/albums/planespotting/web/DSC_5616.jpg",
      "assets/albums/planespotting/web/DSC_5658.jpg",
      "assets/albums/planespotting/web/DSC_5663.jpg",
    ],
  },
];

currentYear.textContent = new Date().getFullYear();

function layoutWorkGrid() {
  const workGrid = document.querySelector(".work-grid");
  if (!workGrid) {
    return;
  }

  const gridStyle = getComputedStyle(workGrid);
  const rowHeight = parseFloat(gridStyle.gridAutoRows);
  const rowGap = parseFloat(gridStyle.rowGap);

  workCards.forEach((card) => {
    const image = card.querySelector("img");
    const width = Number(image.getAttribute("width")) || image.naturalWidth;
    const height = Number(image.getAttribute("height")) || image.naturalHeight;
    const renderedWidth = image.getBoundingClientRect().width;

    if (!width || !height || !renderedWidth) {
      return;
    }

    const photoHeight = renderedWidth * (height / width);
    const captionHeight = card.querySelector(".work-meta").getBoundingClientRect().height;
    const rowSpan = Math.ceil((photoHeight + captionHeight + rowGap) / (rowHeight + rowGap));
    card.style.gridRowEnd = `span ${rowSpan}`;
  });
}

let workGridResizeFrame = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(workGridResizeFrame);
  workGridResizeFrame = requestAnimationFrame(layoutWorkGrid);
});
layoutWorkGrid();
document.fonts.ready.then(layoutWorkGrid);

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  siteNav.classList.toggle("is-open", !isExpanded);
});

siteNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
  });
});

function openLightbox(src, alt, title, caption) {
  lightboxImage.src = src;
  lightboxImage.alt = alt;
  lightboxTitle.textContent = title;
  lightboxCaption.textContent = caption;
  lightbox.showModal();
}

workCards.forEach((card) => {
  card.addEventListener("click", () => {
    const image = card.querySelector("img");
    openLightbox(image.src, image.alt, card.dataset.title, card.dataset.caption);
  });
});

function openAlbum(album) {
  albumViewerTitle.textContent = album.title;
  albumViewerCount.textContent = `${album.photos.length} photographs`;
  albumPhotoGrid.replaceChildren();

  album.photos.forEach((src, index) => {
    const photoNumber = index + 1;
    const figure = document.createElement("figure");
    const button = document.createElement("button");
    const image = document.createElement("img");
    const caption = document.createElement("figcaption");

    figure.className = "album-photo";
    button.className = "album-photo-open";
    button.type = "button";
    button.dataset.src = src;
    button.dataset.albumTitle = album.title;
    button.dataset.photoNumber = String(photoNumber);
    button.dataset.photoCount = String(album.photos.length);
    button.setAttribute("aria-label", `View ${album.title} photo ${photoNumber}`);
    image.src = src;
    image.alt = "";
    image.loading = "eager";
    image.decoding = "async";
    caption.textContent = `Photo ${String(photoNumber).padStart(2, "0")} of ${album.photos.length}`;
    button.append(image);
    figure.append(button, caption);
    albumPhotoGrid.append(figure);
  });

  albumViewer.showModal();
}

albumCoverButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const album = albums.find((item) => item.id === button.dataset.album);
    if (!album) {
      throw new Error(`Unknown photo album: ${button.dataset.album}`);
    }

    openAlbum(album);
  });
});

albumPhotoGrid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const button = event.target.closest(".album-photo-open");
  if (!button) {
    return;
  }

  const photoNumber = Number(button.dataset.photoNumber);
  openLightbox(
    button.dataset.src,
    `${button.dataset.albumTitle} photo ${photoNumber}`,
    button.dataset.albumTitle,
    `${String(photoNumber).padStart(2, "0")} / ${button.dataset.photoCount}`,
  );
});

albumViewerClose.addEventListener("click", () => {
  albumViewer.close();
});

albumViewer.addEventListener("click", (event) => {
  if (event.target === albumViewer) {
    albumViewer.close();
  }
});

albumViewer.addEventListener("close", () => {
  albumPhotoGrid.replaceChildren();
});

lightboxClose.addEventListener("click", () => {
  lightbox.close();
});

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    lightbox.close();
  }
});

lightbox.addEventListener("close", () => {
  lightboxImage.removeAttribute("src");
});

const revealTargets = document.querySelectorAll(
  ".section-heading, .work-card, .album-card, .about-image-wrap, .about-copy, .contact-section > *",
);

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
  revealTargets.forEach((target) => target.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -40px 0px", threshold: 0.12 },
  );

  revealTargets.forEach((target) => {
    target.classList.add("will-reveal");
    revealObserver.observe(target);
  });
}
