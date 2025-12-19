import { FilesetResolver, HandLandmarker, DrawingUtils, HandLandmarkerResult } from "@mediapipe/tasks-vision";

export class GestureService {
  private handLandmarker: HandLandmarker | undefined;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private drawingUtils: DrawingUtils | null = null;
  private runningMode: "IMAGE" | "VIDEO" = "VIDEO";
  
  // Callbacks
  private onResult: (result: HandLandmarkerResult) => void;

  constructor(onResult: (result: HandLandmarkerResult) => void) {
    this.onResult = onResult;
  }

  async initialize() {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
    );
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: this.runningMode,
      numHands: 1
    });
  }

  async startWebcam(videoElement: HTMLVideoElement, canvasElement: HTMLCanvasElement) {
    this.video = videoElement;
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext("2d");
    if(this.ctx) {
        this.drawingUtils = new DrawingUtils(this.ctx);
    }

    // Relaxed constraints to avoid 'Requested device not found' (OverconstrainedError)
    // We prefer user facing camera, but fallback to any video source.
    const constraints = { 
      video: { 
        facingMode: "user",
        width: { ideal: 320 },
        height: { ideal: 240 }
      } 
    };
    
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
             throw new Error("Browser API navigator.mediaDevices.getUserMedia not available");
        }
        
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        if (this.video) {
          this.video.srcObject = stream;
          this.video.addEventListener("loadeddata", this.predictWebcam);
        }
    } catch (error) {
        console.error("Error accessing webcam:", error);
        throw error;
    }
  }

  predictWebcam = () => {
    if (!this.handLandmarker || !this.video || !this.canvas || !this.ctx) return;

    // Resize canvas to match video
    if (this.canvas.width !== this.video.videoWidth) {
        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;
    }

    let startTimeMs = performance.now();
    if (this.video.currentTime > 0) {
      const result = this.handLandmarker.detectForVideo(this.video, startTimeMs);
      
      // Draw Logic
      this.ctx.save();
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      if (result.landmarks) {
        for (const landmarks of result.landmarks) {
          if(this.drawingUtils) {
             this.drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
                color: "#FF69B4",
                lineWidth: 3
              });
              this.drawingUtils.drawLandmarks(landmarks, { color: "#FFFFFF", lineWidth: 1, radius: 3 });
          }
        }
      }
      this.ctx.restore();

      // Send result back to React
      this.onResult(result);
    }

    window.requestAnimationFrame(this.predictWebcam);
  };
}