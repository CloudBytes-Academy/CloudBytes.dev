---
title: "Received & return a file from in-memory buffer using FastAPI"
description: "How to receive a file to the in-memory buffer and then return the file from buffer using FastAPI without saving it to disk."
pubDate: "2021-10-15"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "received-return-a-file-from-in-memory-buffer-using-fastapi"
tags:
    - "python"
    - "fastapi"
keywords:
    - "python"
    - "fastapi"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---
FastAPI is fast becoming the go-to choice to write APIs using Python mostly due to its asynchronous nature. 

FastAPI by default will use `JSONResponse` to return responses, however, it has the ability to return several custom responses including `HTMLResponse` and `FileResponse`. `HTMLResponse` takes the HTML content as a string, while `FileResponse` returns a file that is saved on the disk and requires its path.

E.g. from [FastAPI Documentation](https://fastapi.tiangolo.com/advanced/custom-response/#fileresponse), 
```python
from fastapi import FastAPI
from fastapi.responses import FileResponse

file_path = "sample-file.mp4"
app = FastAPI()


@app.get("/", response_class=FileResponse)
async def main():
    return file_path
```

So what if you wanted to send a file that is currently in the memory buffer, directly without the additional step of saving it on the disk? 

## Sending a file with StreamingResponse
One way of sending a file from memory is by using `StreamingResponse`. It takes an iterator, or a file-like object, and sends the content piece by piece. The example in the FastAPI documentation streams a file from the disk, e.g.
```python
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

some_file_path = "large-video-file.mp4"
app = FastAPI()


@app.get("/")
def main():
    def iterfile():  
        with open(some_file_path, mode="rb") as file_like:  
            yield from file_like  

    return StreamingResponse(iterfile(), media_type="video/mp4")
```

A file opened from the disk is only one kind of file-like object. A `BytesIO` buffer is another, so you can pass a file that only exists in memory directly to `StreamingResponse`, without saving it to the disk first.

## Using StreamingResponse with an in-memory buffer
Instead what we will do is, 
1. Receive the image directly in memory
2. Apply the PIL `BLUR` filter to the image
3. Return the image directly without saving


```python
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import StreamingResponse
from io import BytesIO
from PIL import Image, ImageFilter

app = FastAPI()

@app.post("/")
def image_filter(img: UploadFile = File(...)):
    # Convert to RGB, as PIL can't blur palette images or save transparent images as JPEG
    original_image = Image.open(img.file).convert("RGB")
    original_image = original_image.filter(ImageFilter.BLUR)

    filtered_image = BytesIO()
    original_image.save(filtered_image, "JPEG")
    filtered_image.seek(0)

    return StreamingResponse(filtered_image, media_type="image/jpeg")
```

The `convert("RGB")` call matters when someone uploads a PNG or a GIF. Without it, PIL raises an error for palette images and for images with transparency, because JPEG supports neither.

As the whole image is already in memory, you could also return it in one go with a plain `Response` instead of streaming it. Import `Response` from `fastapi.responses` and change the last line to

```python
    return Response(content=filtered_image.getvalue(), media_type="image/jpeg")
```

### Testing the API
Save the above code in a file named app.py

You need to install the following libraries for this to work
```
pip install fastapi
pip install "uvicorn[standard]"
pip install Pillow
pip install python-multipart
```

Then fire up the FastAPI app by running
```bash
uvicorn app:app --reload
```

This should start the app on `http://127.0.0.1:8000` as shown below

![Uvicorn run](/images/99999975-uvicorn_run.png)

Open the Swagger UI using any browser by opening the link `http://127.0.0.1:8000/docs`, then click on **Try it out**, choose an image and press **Execute**.

![Swagger UI](/images/99999975-swagger_ui.png)
After that if you scroll below you should see a blurred image. 

An example of before and after is shown below, (but really this is just an excuse to show you a cat pic)
![Blurred Cat](/images/99999975-cat_pic.jpg)
