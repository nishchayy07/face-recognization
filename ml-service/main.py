from fastapi import FastAPI, UploadFile, File, HTTPException
import face_recognition
import numpy as np
import io
from PIL import Image

app = FastAPI()

@app.get("/")
def read_root():
    return {"status": "ML Service is running"}

@app.post("/extract-faces")
async def extract_faces(file: UploadFile = File(...)):
    try:
        # Read the image bytes
        contents = await file.read()
        image_stream = io.BytesIO(contents)
        
        # Open image and convert to RGB (required by face_recognition)
        image = Image.open(image_stream).convert("RGB")
        img_array = np.array(image)
        
        # Detect face locations and generate encodings
        face_locations = face_recognition.face_locations(img_array)
        face_encodings = face_recognition.face_encodings(img_array, face_locations)
        
        # Prepare response
        results = []
        for location, encoding in zip(face_locations, face_encodings):
            results.append({
                "bounding_box": {
                    "top": location[0],
                    "right": location[1],
                    "bottom": location[2],
                    "left": location[3]
                },
                "encoding": encoding.tolist()
            })
            
        return {"faces_found": len(results), "results": results}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/compare-faces")
async def compare_faces(reference_encoding: list, target_encodings: list, tolerance: float = 0.6):
    try:
        ref = np.array(reference_encoding)
        targets = np.array(target_encodings)
        
        # Returns a list of True/False values
        matches = face_recognition.compare_faces(targets, ref, tolerance=tolerance)
        # Returns the actual distance (lower is better)
        distances = face_recognition.face_distance(targets, ref)
        
        return {
            "matches": matches,
            "distances": distances.tolist()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
