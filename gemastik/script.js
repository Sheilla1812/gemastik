// Global variables
let isRecording = false
let screenshots = []
let currentDance = []
let errorCount = 0
let screenshotCounter = 1 // Untuk numbering screenshot berurutan

// Dance data
const danceData = {
  saman: {
    title: "Tari Saman",
    description:
      "Pelajari gerakan dasar tari Saman dari Aceh. Perhatikan posisi tangan, gerakan badan, dan sinkronisasi dengan musik.",
    video: "videos/tarisaman.mp4",
    errors: [
      "Posisi tangan terlalu rendah",
      "Gerakan kaki tidak sinkron",
      "Postur tubuh kurang tegak",
      "Timing gerakan terlalu cepat",
    ],
  },
  kecak: {
    title: "Tari Kecak",
    description: "Pelajari gerakan melingkar tari Kecak dari Bali. Fokus pada gerakan tangan dan ekspresi wajah.",
    video: "videos/tarikecak.mp4",
    errors: [
      "Gerakan melingkar kurang halus",
      "Ekspresi wajah kurang ekspresif",
      "Posisi duduk tidak stabil",
      "Koordinasi dengan musik kurang tepat",
    ],
  },
  pendet: {
    title: "Tari Pendet",
    description: "Pelajari gerakan anggun tari Pendet dari Bali. Perhatikan kelembutan dan keanggunan setiap gerakan.",
    video: "videos/taripendet.mp4",
    errors: [
      "Gerakan tangan kurang lemah gemulai",
      "Langkah kaki terlalu keras",
      "Postur tubuh kurang anggun",
      "Ekspresi wajah kurang lembut",
    ],
  },
  jaipong: {
    title: "Tari Jaipong",
    description: "Pelajari gerakan energik tari Jaipong dari Jawa Barat. Fokus pada dinamika dan kekuatan gerakan.",
    video: "videos/tarijaipong.mp4",
    errors: [
      "Gerakan kurang energik",
      "Koordinasi tangan dan kaki kurang sinkron",
      "Ekspresi wajah kurang ekspresif",
      "Timing dengan musik tidak tepat",
    ],
  },
}

// Initialize when page loads
document.addEventListener("DOMContentLoaded", () => {
  initializePage()
})

function initializePage() {
  // Check if we're on the learning page
  if (document.getElementById("user-camera")) {
    initializeLearningPage()
    
    // Pastikan section screenshot tersembunyi saat halaman dimuat
    const screenshotsSection = document.getElementById("screenshots-section")
    if (screenshotsSection) {
      screenshotsSection.style.display = "none"
    }
  }

  // Check URL parameters for selected dance
  const urlParams = new URLSearchParams(window.location.search)
  const selectedDance = urlParams.get("dance")
  if (selectedDance && danceData[selectedDance]) {
    currentDance = selectedDance
    updateDanceContent()
  }
}

function initializeLearningPage() {
  // Camera controls
  const startCameraBtn = document.getElementById("start-camera")
  const stopCameraBtn = document.getElementById("stop-camera")
  const resetSessionBtn = document.getElementById("reset-session")
  const playTutorialBtn = document.getElementById("play-tutorial")

  if (startCameraBtn) {
    startCameraBtn.addEventListener("click", startCamera)
  }
  if (stopCameraBtn) {
    stopCameraBtn.addEventListener("click", stopCamera)
  }
  if (resetSessionBtn) {
    resetSessionBtn.addEventListener("click", resetSession)
  }
  if (playTutorialBtn) {
    playTutorialBtn.addEventListener("click", playTutorial)
  }

  // Update dance selector
  const danceSelector = document.getElementById("dance-selector")
  if (danceSelector) {
    danceSelector.value = currentDance
  }

  updateDanceContent()
  
  // Tidak perlu menjalankan polling lagi karena akan dijalankan saat kamera dimulai
}

// Dance selection functions
function selectDance(danceType) {
  currentDance = danceType
  // Redirect to learning page with selected dance
  window.location.href = `pembelajaran.html?dance=${danceType}`
}

function changeDance() {
  const danceSelector = document.getElementById("dance-selector")
  currentDance = danceSelector.value
  updateDanceContent()
}

function updateDanceContent() {
  const dance = danceData[currentDance]
  if (!dance) return

  // Update title and description
  const titleElement = document.getElementById("dance-title")
  const tutorialTitle = document.getElementById("tutorial-title")
  const tutorialDescription = document.getElementById("tutorial-description")
  const tutorialVideo = document.getElementById("tutorial-video")

  if (titleElement) {
    titleElement.textContent = `Pembelajaran ${dance.title}`
  }
  if (tutorialTitle) {
    tutorialTitle.textContent = `Gerakan Dasar ${dance.title}`
  }
  if (tutorialDescription) {
    tutorialDescription.textContent = dance.description
  }
  if (tutorialVideo) {
    tutorialVideo.src = dance.video
  }
}

// Camera functions
async function startCamera() {
  try {
    const video = document.getElementById("user-camera")
    const overlay = document.getElementById("camera-overlay")
    const indicator = document.getElementById("recording-indicator")
    const recordingText = document.getElementById("recording-text")
    const startBtn = document.getElementById("start-camera")
    const stopBtn = document.getElementById("stop-camera")
    
    // Cek apakah server Python aktif
    try {
      const response = await fetch("http://localhost:5000/evaluate")
      if (!response.ok) {
        throw new Error("Server Python tidak merespon dengan benar")
      }
      
      // Server Python aktif, gunakan video feed dari Python
      
      // 1. Ubah tag video menjadi img untuk menerima MJPEG stream
      const videoContainer = video.parentElement
      
      // Buat elemen img baru untuk menggantikan video
      const imgElement = document.createElement("img")
      imgElement.id = "user-camera"
      imgElement.style.width = "100%"
      imgElement.style.height = "auto"
      
      // Tambahkan timestamp untuk menghindari caching browser
      const timestamp = new Date().getTime()
      imgElement.src = `http://localhost:5000/video_feed?t=${timestamp}`
      
      // Ganti elemen video dengan img
      videoContainer.replaceChild(imgElement, video)
      
      // Update tampilan UI
      overlay.style.display = "none"
      indicator.classList.add("active")
      recordingText.textContent = "Sedang Merekam"
      startBtn.style.display = "none"
      stopBtn.style.display = "inline-block"
      
      isRecording = true
      
      // Mulai polling untuk evaluasi dari server Python
      startErrorDetectionFromPython()
      
      showNotification("success", "Kamera Aktif", "Pembelajaran dimulai dengan pose detection. Ikuti gerakan tutorial!")
      
    } catch (error) {
      console.error("Server Python tidak aktif:", error)
      
      // Server Python tidak aktif, gunakan kamera lokal (fallback)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      })
      
      video.srcObject = stream
      overlay.style.display = "none"
      indicator.classList.add("active")
      recordingText.textContent = "Sedang Merekam (lokal)"
      startBtn.style.display = "none"
      stopBtn.style.display = "inline-block"
      
      isRecording = true
      
      // Start error detection simulation karena tidak ada Python server
      startErrorDetection()
      
      showNotification("warning", "Mode Lokal", "Server pose detection tidak aktif. Menggunakan kamera lokal tanpa deteksi pose.")
    }
    
  } catch (error) {
    console.error("Error accessing camera:", error)
    showNotification("error", "Error Kamera", "Tidak dapat mengakses kamera. Pastikan Anda memberikan izin kamera.")
  }
}

function stopCamera() {
  const video = document.getElementById("user-camera")
  const overlay = document.getElementById("camera-overlay")
  const indicator = document.getElementById("recording-indicator")
  const recordingText = document.getElementById("recording-text")
  const startBtn = document.getElementById("start-camera")
  const stopBtn = document.getElementById("stop-camera")
  const screenshotsSection = document.getElementById("screenshots-section")
  
  // Hentikan polling evaluasi
  if (window.errorDetectionInterval) {
    clearInterval(window.errorDetectionInterval)
  }
  
  // Cek apakah elemen adalah img (dari Python) atau video (lokal)
  if (video.tagName.toLowerCase() === "img") {
    // Jika ini adalah stream dari Python, ganti kembali ke video element kosong
    const videoContainer = video.parentElement
    
    const videoElement = document.createElement("video")
    videoElement.id = "user-camera"
    videoElement.autoplay = true
    videoElement.muted = true
    
    // Ganti elemen img dengan video
    videoContainer.replaceChild(videoElement, video)
  } else if (video.srcObject) {
    // Jika ini adalah video lokal
    const tracks = video.srcObject.getTracks()
    tracks.forEach((track) => track.stop())
    video.srcObject = null
  }
  
  overlay.style.display = "flex"
  indicator.classList.remove("active")
  recordingText.textContent = "Tidak Aktif"
  startBtn.style.display = "inline-block"
  stopBtn.style.display = "none"
  
  // Sembunyikan bagian screenshot saat kamera dimatikan
  screenshotsSection.style.display = "none"
  
  isRecording = false
  
  // Kirim sinyal ke server untuk berhenti jika tersedia
  fetch("http://localhost:5000/stop_processing").catch(() => {
    // Abaikan error jika server tidak tersedia
  })
  
  showNotification("success", "Kamera Dihentikan", "Sesi pembelajaran telah berakhir.")
}

function resetSession() {
  screenshots = []
  errorCount = 0
  screenshotCounter = 1
  
  const screenshotsSection = document.getElementById("screenshots-section")
  if (screenshotsSection) {
    screenshotsSection.style.display = "none"
  }

  showNotification("success", "Sesi Direset", "Semua data pembelajaran telah dihapus.")
}

// Polling evaluasi dari server Python
function startErrorDetectionFromPython() {
  if (!isRecording) return
  
  // Hapus interval yang sudah ada jika ada
  if (window.errorDetectionInterval) {
    clearInterval(window.errorDetectionInterval)
  }
  
  // Buat interval baru untuk polling
  window.errorDetectionInterval = setInterval(() => {
    if (!isRecording) {
      clearInterval(window.errorDetectionInterval)
      
      // Pastikan screenshot section disembunyikan jika kamera dimatikan
      const screenshotsSection = document.getElementById("screenshots-section")
      if (screenshotsSection) {
        screenshotsSection.style.display = "none"
      }
      
      return
    }
    
    fetch("http://localhost:5000/evaluate")
      .then((res) => res.json())
      .then((data) => {
        if (data.error_detected) {
          showNotification("error", "Koreksi Gerakan", data.message)
          
          // Ambil screenshot
          captureScreenshot(data.message)
          
          // Pastikan tampilan screenshot diperbarui dan terlihat
          // Tampilkan hanya jika kamera masih aktif
          const screenshotsSection = document.getElementById("screenshots-section")
          if (screenshotsSection && isRecording) {
            screenshotsSection.style.display = "block"
          }
          
          errorCount++
        }
      })
      .catch((err) => {
        console.error("Gagal ambil evaluasi gerakan:", err)
      })
  }, 5000) // Polling setiap 2 detik
}

// Error detection simulation (fallback jika tidak ada Python server)
function startErrorDetection() {
  if (!isRecording) return

  // Simulate error detection every 8-15 seconds
  const randomDelay = Math.random() * 7000 + 8000 // 8-15 seconds

  setTimeout(() => {
    if (isRecording) {
      // 40% chance of error
      if (Math.random() < 0.4) {
        triggerError()
      }
      startErrorDetection() // Continue detection
    }
  }, randomDelay)
}

function triggerError() {
  const dance = danceData[currentDance]
  const randomError = dance.errors[Math.floor(Math.random() * dance.errors.length)]

  // Gunakan notification yang tidak mengganggu
  showNotification("error", "Koreksi Gerakan", randomError)

  // Simpan error message untuk screenshot
  captureScreenshot(randomError)
  errorCount++
}

function captureScreenshot(errorMessage = null) {
  // Periksa apakah kamera aktif, jika tidak, jangan lanjutkan
  if (!isRecording) {
    console.log("Kamera tidak aktif, screenshot tidak diambil");
    return;
  }

  const element = document.getElementById("user-camera")
  const canvas = document.getElementById("screenshot-canvas")
  const ctx = canvas.getContext("2d")
  
  // Cek apakah elemen adalah img (dari Python) atau video (lokal)
  if (element.tagName.toLowerCase() === "img") {
    try {
      // Jika ini adalah stream dari Python
      canvas.width = element.naturalWidth || 640
      canvas.height = element.naturalHeight || 480
      
      // Coba gambar img ke canvas, jika gagal gunakan pendekatan alternatif
      ctx.drawImage(element, 0, 0, canvas.width, canvas.height)
    } catch(e) {
      console.error("Error saat membuat screenshot dari stream Python:", e)
      
      // Pendekatan alternatif: Buat screenshot dari sumber stream
      // Ambil URL sumber stream dan tambahkan timestamp baru
      const timestamp = new Date().getTime()
      const streamUrl = `http://localhost:5000/video_feed?t=${timestamp}`
      
      // Buat elemen img baru untuk mengambil frame terbaru
      const tempImg = new Image()
      tempImg.crossOrigin = "anonymous"  // Penting untuk CORS
      tempImg.src = streamUrl
      
      // Lanjutkan dengan screenshot dari URL terakhir yang diketahui
      const screenshot = element.src
      screenshots.push({
        image: screenshot,
        timestamp: new Date().toLocaleTimeString(),
        dance: currentDance,
        number: screenshotCounter++,
        errorMessage: errorMessage,
      })
      
      updateScreenshotsDisplay()
      return
    }
  } else if (element.videoWidth && element.videoHeight) {
    // Jika ini adalah video lokal
    canvas.width = element.videoWidth
    canvas.height = element.videoHeight
    ctx.drawImage(element, 0, 0)
  } else {
    console.error("Tidak dapat mengambil screenshot: element tidak memiliki dimensi")
    return
  }

  const screenshot = canvas.toDataURL("image/png")
  screenshots.push({
    image: screenshot,
    timestamp: new Date().toLocaleTimeString(),
    dance: currentDance,
    number: screenshotCounter++,
    errorMessage: errorMessage,
  })

  updateScreenshotsDisplay()
}

function updateScreenshotsDisplay() {
  const screenshotsSection = document.getElementById("screenshots-section")
  const screenshotsList = document.getElementById("screenshots-list")

  // Cek jika screenshots tidak kosong DAN kamera sedang aktif
  if (screenshots.length > 0 && isRecording) {
    screenshotsSection.style.display = "block"
    screenshotsList.innerHTML = ""

    screenshots.forEach((screenshot, index) => {
      const screenshotDiv = document.createElement("div")
      screenshotDiv.className = "screenshot-item"

      const recommendations = [
        "Perbaiki postur tubuh agar lebih tegak",
        "Perhatikan sinkronisasi gerakan dengan musik",
        "Latih gerakan tangan agar lebih halus",
        "Fokus pada ekspresi wajah yang sesuai",
      ]

      const randomRecommendation = recommendations[Math.floor(Math.random() * recommendations.length)]

      screenshotDiv.innerHTML = `
                <div class="screenshot-image">
                    <img src="${screenshot.image}" alt="Screenshot ${screenshot.number}">
                    <div class="screenshot-number">${screenshot.number}</div>
                    <button class="download-btn" onclick="downloadScreenshot(${index})">⬇</button>
                </div>
                <div class="screenshot-details">
                    <h5>Kesalahan ${screenshot.number}</h5>
                    <div class="error-message">${screenshot.errorMessage || "Gerakan tidak sesuai"}</div>
                    <div class="timestamp">Waktu: ${screenshot.timestamp}</div>
                    <div class="individual-evaluation">
                        <strong>Evaluasi:</strong>
                        <ul>
                            <li>Jenis kesalahan: ${screenshot.errorMessage || "Gerakan tidak sesuai"}</li>
                            <li>Tingkat kesalahan: ${index < 2 ? "Ringan" : index < 4 ? "Sedang" : "Berat"}</li>
                            <li>Rekomendasi: ${randomRecommendation}</li>
                        </ul>
                    </div>
                </div>
            `
      screenshotsList.appendChild(screenshotDiv)
    })
  } else {
    screenshotsSection.style.display = "none"
  }
}

function downloadScreenshot(index) {
  const screenshot = screenshots[index]
  const link = document.createElement("a")
  link.download = `kesalahan-${currentDance}-${index + 1}.png`
  link.href = screenshot.image
  link.click()
}

function updateEvaluation() {}

// Tutorial video functions
function playTutorial() {
  const video = document.getElementById("tutorial-video")
  const overlay = document.getElementById("tutorial-overlay")

  video.play()
  overlay.style.display = "none"

  video.addEventListener("pause", () => {
    overlay.style.display = "flex"
  })

  video.addEventListener("ended", () => {
    overlay.style.display = "flex"
  })
}

// PHP-like functionality simulation (in real implementation, this would be server-side)
function saveProgress() {
  const progressData = {
    dance: currentDance,
    errors: errorCount,
    screenshots: screenshots.length,
    timestamp: new Date().toISOString(),
  }

  // In real implementation, this would send data to PHP backend
  localStorage.setItem("sitari_progress", JSON.stringify(progressData))
  console.log("Progress saved:", progressData)
}

function loadProgress() {
  const saved = localStorage.getItem("sitari_progress")
  if (saved) {
    const progressData = JSON.parse(saved)
    console.log("Progress loaded:", progressData)
    return progressData
  }
  return null
}

function showNotification(type, title, message) {
  const notificationArea = document.getElementById("notification-area")

  const notification = document.createElement("div")
  notification.className = `notification ${type} subtle`

  const icon = type === "error" ? "⚠️" : type === "success" ? "✅" : type === "warning" ? "⚠️" : "ℹ️"

  notification.innerHTML = `
        <div class="notification-content">
            <div class="notification-icon">${icon}</div>
            <div class="notification-text">
                <div class="notification-message">${message}</div>
            </div>
        </div>
        <button class="notification-close" onclick="closeNotification(this)">×</button>
    `

  notificationArea.appendChild(notification)

  // Auto remove after 3 seconds for error notifications
  if (type === "error") {
    setTimeout(() => {
      if (notification.parentNode) {
        closeNotification(notification.querySelector(".notification-close"))
      }
    }, 6000)
  } else {
    // Auto remove after 5 seconds for other notifications
    setTimeout(() => {
      if (notification.parentNode) {
        closeNotification(notification.querySelector(".notification-close"))
      }
    }, 7000)
  }
}

function closeNotification(closeBtn) {
  const notification = closeBtn.parentNode
  notification.style.animation = "slideOut 0.3s ease-in forwards"
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification)
    }
  }, 300)
}