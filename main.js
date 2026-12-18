function rgbToHex(color) {
    if (typeof color === "string" && color.startsWith("#")) {
        return color.toUpperCase();
    }

    let rgb;

    if (typeof color === "string") {
        const match = color.match(/\d+/g);
        if (!match || match.length < 3) return color;
        rgb = match.slice(0, 3).map(Number);
    } else {
        rgb = color;
    }

    return (
        "#" +
        rgb
            .map(value => {
                const hex = Math.max(0, Math.min(255, value))
                    .toString(16)
                    .padStart(2, "0");
                return hex;
            })
            .join("")
    ).toUpperCase();
}


async function copyColor(hex, element) {
    try {
        await navigator.clipboard.writeText(hex);

        const originalText = element.textContent;
        element.textContent = "Copied!";

        setTimeout(() => {
            element.textContent = originalText;
        }, 1000);
    } catch (error) {
        console.error("Unable to copy color:", error);
    }
}


function exportColors(colors) {
    if (!colors || colors.length === 0) {
        alert("Generate a palette first!");
        return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const colorWidth = 150;
    const colorHeight = 150;
    const padding = 30;
    const labelHeight = 40;

    canvas.width = colors.length * colorWidth + padding * 2;
    canvas.height = colorHeight + labelHeight + padding * 2;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    colors.forEach((color, index) => {
        const hex = rgbToHex(color);
        const x = padding + index * colorWidth;

        ctx.fillStyle = hex;
        ctx.fillRect(x, padding, colorWidth, colorHeight);

        ctx.fillStyle = "#000000";
        ctx.font = "16px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            hex,
            x + colorWidth / 2,
            padding + colorHeight + 25
        );
    });

    const link = document.createElement("a");
    link.download = "color-palette.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
}


function initRandomGenerator() {
    const paletteContainer = document.getElementById("colorPalette");
    const generateBtn = document.getElementById("generateBtn");
    const exportBtn = document.getElementById("exportRandomPalette");

    if (!paletteContainer || !generateBtn) return;

    let currentColors = [];

    function getRandomColor() {
        const letters = "0123456789ABCDEF";
        let color = "#";

        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }

        return color;
    }

    function createCard(color) {
        const card = document.createElement("div");
        card.className = "colorCard";
        card.style.backgroundColor = color;

        const colorCode = document.createElement("span");
        colorCode.className = "colorCode";
        colorCode.textContent = color;

        card.appendChild(colorCode);

        return card;
    }

    function generatePalette() {
        paletteContainer.innerHTML = "";
        currentColors = [];

        for (let i = 0; i < 4; i++) {
            const color = getRandomColor();

            currentColors.push(color);
            paletteContainer.appendChild(createCard(color));
        }
    }

    paletteContainer.addEventListener("click", event => {
        const colorCode = event.target.closest(".colorCode");

        if (!colorCode) return;

        copyColor(colorCode.textContent, colorCode);
    });

    generateBtn.addEventListener("click", generatePalette);

    if (exportBtn) {
        exportBtn.addEventListener("click", () => {
            exportColors(currentColors);
        });
    }

    generatePalette();
}


function initImagePalette() {
    const imageInput = document.getElementById("imageInput");
    const uploadedPreview = document.getElementById("uploadedPreview");
    const generateBtn = document.getElementById("generateImagePalette");
    const exportBtn = document.getElementById("exportPalette");
    const paletteContainer = document.getElementById("paletteContainer");

    if (
        !imageInput ||
        !uploadedPreview ||
        !generateBtn ||
        !paletteContainer
    ) {
        return;
    }

    let selectedImage = null;
    let currentColors = [];

    generateBtn.disabled = true;
    if (exportBtn) exportBtn.disabled = true;

    imageInput.addEventListener("change", event => {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please upload a valid image.");
            imageInput.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = function (e) {
            const image = new Image();

            image.onload = function () {
                selectedImage = image;

                uploadedPreview.src = e.target.result;
                uploadedPreview.style.display = "block";

                generateBtn.disabled = false;

                paletteContainer.innerHTML = "";
                currentColors = [];
                if (exportBtn) exportBtn.disabled = true;
            };

            image.onerror = function () {
                alert("Unable to load this image.");
            };

            image.src = e.target.result;
        };

        reader.readAsDataURL(file);
    });


    function extractColors(image) {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        const maxSize = 200;

        let width = image.width;
        let height = image.height;

        if (width > height) {
            if (width > maxSize) {
                height = Math.round(height * maxSize / width);
                width = maxSize;
            }
        } else {
            if (height > maxSize) {
                width = Math.round(width * maxSize / height);
                height = maxSize;
            }
        }

        canvas.width = width;
        canvas.height = height;

        context.drawImage(image, 0, 0, width, height);

        const imageData = context.getImageData(
            0,
            0,
            width,
            height
        );

        const pixels = imageData.data;
        const colors = [];

        for (let i = 0; i < pixels.length; i += 160) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const alpha = pixels[i + 3];

            if (alpha < 125) continue;

            colors.push([r, g, b]);
        }

        if (colors.length === 0) {
            return [];
        }

        return kMeans(colors, 20);
    }


    function kMeans(colors, k) {
        const uniqueColors = [];

        colors.forEach(color => {
            const key = color.join(",");

            if (!uniqueColors.some(c => c.join(",") === key)) {
                uniqueColors.push(color);
            }
        });

        if (uniqueColors.length === 0) return [];

        k = Math.min(k, uniqueColors.length);

        let centroids = [];

        const step = Math.max(
            1,
            Math.floor(uniqueColors.length / k)
        );

        for (let i = 0; i < k; i++) {
            centroids.push([...uniqueColors[i * step]]);
        }

        let clusters = [];

        for (let iteration = 0; iteration < 10; iteration++) {
            clusters = Array.from(
                { length: k },
                () => []
            );

            colors.forEach(color => {
                let minDistance = Infinity;
                let closestCentroid = 0;

                centroids.forEach((centroid, index) => {
                    const distance = euclideanDistance(
                        color,
                        centroid
                    );

                    if (distance < minDistance) {
                        minDistance = distance;
                        closestCentroid = index;
                    }
                });

                clusters[closestCentroid].push(color);
            });

            const newCentroids = clusters.map(
                (cluster, index) => {
                    if (cluster.length === 0) {
                        return centroids[index];
                    }

                    const total = cluster.reduce(
                        (sum, color) => {
                            return [
                                sum[0] + color[0],
                                sum[1] + color[1],
                                sum[2] + color[2]
                            ];
                        },
                        [0, 0, 0]
                    );

                    return total.map(value =>
                        Math.round(value / cluster.length)
                    );
                }
            );

            centroids = newCentroids;
        }

        const result = clusters
            .map((cluster, index) => ({
                color: centroids[index],
                count: cluster.length
            }))
            .filter(item => item.count > 0)
            .sort((a, b) => b.count - a.count)
            .map(item => item.color);

        return result;
    }


    function euclideanDistance(color1, color2) {
        const r = color1[0] - color2[0];
        const g = color1[1] - color2[1];
        const b = color1[2] - color2[2];

        return Math.sqrt(
            r * r + g * g + b * b
        );
    }


    function displayPalette(colors) {
        paletteContainer.innerHTML = "";

        colors.forEach(color => {
            const hex = rgbToHex(color);

            const colorBox = document.createElement("div");
            colorBox.className = "color-box";
            colorBox.style.backgroundColor = hex;

            const colorCode = document.createElement("span");
            colorCode.className = "colorCode";
            colorCode.textContent = hex;

            colorBox.appendChild(colorCode);
            paletteContainer.appendChild(colorBox);
        });
    }


    generateBtn.addEventListener("click", () => {
        if (!selectedImage) {
            alert("Please upload an image first.");
            return;
        }

        currentColors = extractColors(selectedImage);

        if (currentColors.length === 0) {
            alert("No colors could be extracted from this image.");
            return;
        }

        displayPalette(currentColors);
        if (exportBtn) exportBtn.disabled = false;
    });


    paletteContainer.addEventListener("click", event => {
        const colorCode = event.target.closest(".colorCode");

        if (!colorCode) return;

        copyColor(colorCode.textContent, colorCode);
    });


    if (exportBtn) {
      exportBtn.disabled = true;
        exportBtn.addEventListener("click", () => {
            exportColors(currentColors);
        });
    }
}


document.addEventListener("DOMContentLoaded", () => {
    initRandomGenerator();
    initImagePalette();
});