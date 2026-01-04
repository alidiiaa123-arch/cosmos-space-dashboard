document.addEventListener("DOMContentLoaded", () => {
  const NASA_API_KEY = "DEMO_KEY";
  const SPACE_DEVS_API = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
  const PLANETS_API = "https://api.le-systeme-solaire.net/rest/bodies/";

  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".app-section");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebar = document.getElementById("sidebar");

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      
      navLinks.forEach((l) => {
        l.classList.remove("bg-blue-500/10", "text-blue-400");
        l.classList.add("text-slate-300", "hover:bg-slate-800");
      });

      link.classList.remove("text-slate-300", "hover:bg-slate-800");
      link.classList.add("bg-blue-500/10", "text-blue-400");

      const targetId = link.getAttribute("data-section");
      sections.forEach((section) => {
        if (section.id === targetId) {
          section.classList.remove("hidden");
        } else {
          section.classList.add("hidden");
        }
      });

      if (window.innerWidth < 1024) {
        sidebar.classList.remove("translate-x-0");
        sidebar.classList.add("-translate-x-full");
      }
    });
  });

  sidebarToggle.addEventListener("click", () => {
    sidebar.classList.toggle("-translate-x-full");
    sidebar.classList.toggle("translate-x-0");
  });

  const dateInput = document.getElementById("apod-date-input");
  const dateSpan = dateInput.nextElementSibling;
  
  const todayStr = new Date().toISOString().split("T")[0];
  dateInput.max = todayStr;
  dateInput.value = todayStr;
  dateSpan.textContent = formatDateReadable(new Date());

  dateInput.addEventListener("change", (e) => {
    dateSpan.textContent = formatDateReadable(new Date(e.target.value));
  });

  async function fetchAPOD(date) {
    const loadingEl = document.getElementById("apod-loading");
    const imageEl = document.getElementById("apod-image");
    
    loadingEl.classList.remove("hidden");
    imageEl.style.opacity = "0.3";

    try {
      const response = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}&date=${date}`);
      const data = await response.json();

      if (data.error) throw new Error(data.error.message);

      document.getElementById("apod-title").textContent = data.title;
      document.getElementById("apod-date").textContent = `Astronomy Picture of the Day - ${data.date}`;
      document.getElementById("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
      document.getElementById("apod-date-info").textContent = data.date;
      document.getElementById("apod-explanation").textContent = data.explanation;
      document.getElementById("apod-copyright").textContent = data.copyright ? `© ${data.copyright}` : "© NASA Public Domain";
      document.getElementById("apod-media-type").textContent = data.media_type;

      if (data.media_type === "image") {
        imageEl.src = data.url;
        imageEl.classList.remove("hidden");
        const existingIframe = document.getElementById("apod-video-frame");
        if (existingIframe) existingIframe.classList.add("hidden");
      } else if (data.media_type === "video") {
        imageEl.classList.add("hidden");
        let iframe = document.getElementById("apod-video-frame");
        if (!iframe) {
          iframe = document.createElement("iframe");
          iframe.id = "apod-video-frame";
          iframe.className = "w-full h-full absolute inset-0";
          document.getElementById("apod-image-container").appendChild(iframe);
        }
        iframe.src = data.url;
        iframe.classList.remove("hidden");
      }

    } catch (error) {
      console.error("Error fetching APOD:", error);
      alert("Failed to load NASA image. Please check your API key.");
    } finally {
      loadingEl.classList.add("hidden");
      imageEl.style.opacity = "1";
    }
  }

  document.getElementById("load-date-btn").addEventListener("click", () => {
    fetchAPOD(dateInput.value);
  });

  document.getElementById("today-apod-btn").addEventListener("click", () => {
    dateInput.value = todayStr;
    dateSpan.textContent = formatDateReadable(new Date());
    fetchAPOD(todayStr);
  });

  fetchAPOD(todayStr);

  async function fetchLaunches() {
    try {
      const response = await fetch(SPACE_DEVS_API);
      const data = await response.json();
      
      if (!data.results || data.results.length === 0) return;

      document.getElementById("launches-count").textContent = `${data.count} Launches`;
      document.getElementById("launches-count-mobile").textContent = data.count;

      const launches = data.results;
      const featured = launches[0];
      const others = launches.slice(1);

      renderFeaturedLaunch(featured);

      const gridContainer = document.getElementById("launches-grid");
      gridContainer.innerHTML = "";
      others.forEach(launch => {
        gridContainer.innerHTML += createLaunchCardHTML(launch);
      });

    } catch (error) {
      console.error("Error fetching launches:", error);
    }
  }

  function renderFeaturedLaunch(launch) {
    const container = document.getElementById("featured-launch");
    const launchDate = new Date(launch.net);
    const timeLeft = getTimeDifference(launchDate);

    container.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured
              </span>
              <span class="px-4 py-1.5 ${getStatusColor(launch.status.abbrev)} rounded-full text-sm font-semibold">
                ${launch.status.abbrev}
              </span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2">
                <i class="fas fa-building"></i> <span>${launch.launch_service_provider.name}</span>
              </div>
              <div class="flex items-center gap-2">
                <i class="fas fa-rocket"></i> <span>${launch.rocket.configuration.name}</span>
              </div>
            </div>
            
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${timeLeft.days}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>

            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i> Date</p>
                <p class="font-semibold text-sm">${launchDate.toLocaleDateString()}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i> Time</p>
                <p class="font-semibold text-sm">${launchDate.toLocaleTimeString()}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i> Location</p>
                <p class="font-semibold text-sm truncate">${launch.pad.location.name}</p>
              </div>
            </div>
            
            <p class="text-slate-300 leading-relaxed mb-6 line-clamp-3">
              ${launch.mission ? launch.mission.description : "No description available."}
            </p>
          </div>
          <div class="flex gap-3">
            <a href="${launch.url}" target="_blank" class="flex-1 px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i> View Full Details
            </a>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
             <img src="${launch.image || './assets/images/placeholder.webp'}" class="w-full h-full object-cover" alt="${launch.name}" onerror="this.src='./assets/images/placeholder.webp'">
          </div>
        </div>
      </div>
    </div>
    `;
  }

  function createLaunchCardHTML(launch) {
    const launchDate = new Date(launch.net);
    const imageSrc = launch.image ? launch.image : './assets/images/placeholder.webp';

    return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
        <img 
            src="${imageSrc}" 
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onerror="this.onerror=null; this.src='./assets/images/placeholder.webp'; this.parentElement.innerHTML='<i class=\'fas fa-rocket text-5xl text-slate-700\'></i>'"
        >
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${getStatusColor(launch.status.abbrev)} backdrop-blur-sm rounded-full text-xs font-semibold">
            ${launch.status.abbrev}
          </span>
        </div>
      </div>
      <div class="p-5">
        <div class="mb-3">
          <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">
            ${launch.name}
          </h4>
          <p class="text-sm text-slate-400 flex items-center gap-2">
            <i class="fas fa-building text-xs"></i>
            ${launch.launch_service_provider ? launch.launch_service_provider.name : 'Unknown'}
          </p>
        </div>
        <div class="space-y-2 mb-4">
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-calendar text-slate-500 w-4"></i>
            <span class="text-slate-300">${launchDate.toLocaleDateString()}</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-rocket text-slate-500 w-4"></i>
            <span class="text-slate-300">${launch.rocket.configuration.name}</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
            <span class="text-slate-300 line-clamp-1">${launch.pad.location.name}</span>
          </div>
        </div>
      </div>
    </div>
    `;
  }

  fetchLaunches();

  const planetApiIds = {
    "mercury": "mercure",
    "venus": "venus",
    "earth": "terre",
    "mars": "mars",
    "jupiter": "jupiter",
    "saturn": "saturne",
    "uranus": "uranus",
    "neptune": "neptune"
  };

  const planetCards = document.querySelectorAll(".planet-card");
  
  planetCards.forEach(card => {
    card.addEventListener("click", () => {
      planetCards.forEach(c => c.style.borderColor = "#334155");
      card.style.borderColor = card.style.getPropertyValue("--planet-color");
      
      const englishId = card.getAttribute("data-planet-id");
      const apiId = planetApiIds[englishId];

      fetchPlanetDetails(apiId, englishId);
    });
  });

  async function fetchPlanetDetails(apiId, englishId) {
    try {
      const response = await fetch(`${PLANETS_API}${apiId}`);
      if (!response.ok) throw new Error("Planet not found");
      const data = await response.json();

      updatePlanetUI(data, englishId);

    } catch (error) {
      console.error("Error fetching planet data:", error);
    }
  }

  function updatePlanetUI(data, englishId) {
    document.getElementById("planet-detail-name").textContent = data.englishName;
    document.getElementById("planet-detail-image").src = `./assets/images/${englishId}.png`; 
    
    document.getElementById("planet-distance").textContent = formatNumber(data.semimajorAxis) + " km";
    document.getElementById("planet-radius").textContent = formatNumber(data.meanRadius) + " km";
    
    if (data.mass) {
        document.getElementById("planet-mass").innerHTML = `${data.mass.massValue} × 10<sup>${data.mass.massExponent}</sup> kg`;
    }
    
    document.getElementById("planet-density").textContent = data.density + " g/cm³";
    document.getElementById("planet-orbital-period").textContent = Math.round(data.sideralOrbit) + " days";
    document.getElementById("planet-rotation").textContent = Math.abs(Math.round(data.sideralRotation)) + " hours";
    document.getElementById("planet-moons").textContent = data.moons ? data.moons.length : 0;
    document.getElementById("planet-gravity").textContent = data.gravity + " m/s²";

    document.getElementById("planet-discoverer").textContent = data.discoveredBy || "Unknown / Ancient";
    document.getElementById("planet-discovery-date").textContent = data.discoveryDate || "Ancient";
    document.getElementById("planet-body-type").textContent = "Planet";
    document.getElementById("planet-volume").textContent = data.vol ? `${data.vol.volValue} × 10^${data.vol.volExponent} km³` : "N/A";

    document.getElementById("planet-perihelion").textContent = formatNumber(data.perihelion) + " km";
    document.getElementById("planet-aphelion").textContent = formatNumber(data.aphelion) + " km";
    document.getElementById("planet-eccentricity").textContent = data.eccentricity;
    document.getElementById("planet-inclination").textContent = data.inclination + "°";
    document.getElementById("planet-axial-tilt").textContent = data.axialTilt + "°";
    document.getElementById("planet-temp").textContent = Math.floor(data.avgTemp - 273.15) + "°C"; 
    
    const descriptions = {
      mercury: "Mercury is the smallest planet in the Solar System and the closest to the Sun.",
      venus: "Venus is the second planet from the Sun and is Earth's closest planetary neighbor.",
      earth: "Earth is the third planet from the Sun and the only astronomical object known to harbor life.",
      mars: "Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System.",
      jupiter: "Jupiter is the fifth planet from the Sun and the largest in the Solar System.",
      saturn: "Saturn is the sixth planet from the Sun and the second-largest in the Solar System, famous for its rings.",
      uranus: "Uranus is the seventh planet from the Sun. It has the third-largest planetary radius and fourth-largest planetary mass.",
      neptune: "Neptune is the eighth and farthest-known Solar planet from the Sun."
    };
    document.getElementById("planet-detail-description").textContent = descriptions[englishId] || "Information loaded from Solar System OpenData API.";
  }

  function formatDateReadable(date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getStatusColor(statusAbbrev) {
    if (["Go", "Success", "Green"].includes(statusAbbrev)) return "bg-green-500/20 text-green-400";
    if (["TBC", "TBD"].includes(statusAbbrev)) return "bg-yellow-500/20 text-yellow-400";
    if (["Failure", "Hold"].includes(statusAbbrev)) return "bg-red-500/20 text-red-400";
    return "bg-blue-500/20 text-blue-400";
  }

  function formatNumber(num) {
    return new Intl.NumberFormat().format(num);
  }

  function getTimeDifference(targetDate) {
    const now = new Date();
    const diff = targetDate - now;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    return { days: days > 0 ? days : 0 };
  }
});