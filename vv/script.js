
const video = document.getElementById("scrollVideo");
const section = document.querySelector(".video-section");

let ticking = false;

function updateVideo() {
    const rect = section.getBoundingClientRect();

    const scrollableDistance = section.offsetHeight - window.innerHeight;

    const scrolled = Math.min(
        Math.max(-rect.top, 0),
        scrollableDistance
    );

    const progress = scrolled / scrollableDistance * 1;

    if (video.duration) {
        video.currentTime = progress * video.duration;
    }

    ticking = false;
}

window.addEventListener("scroll", () => {
    if (!ticking) {
        requestAnimationFrame(updateVideo);
        ticking = true;
    }
});

video.addEventListener("loadedmetadata", updateVideo);
