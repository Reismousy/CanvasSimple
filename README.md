<div align="center">
  <img src="./canvassimple-icon.png" width="140" alt="CanvasSimple Logo">

  <h1>CanvasSimple</h1>

  <p>
    A simple, lightweight desktop drawing application built with JavaScript and Tauri.
  </p>
</div>

---
# CanvasSimple

A simple, lightweight desktop drawing application built with JavaScript and Tauri.

**CanvasSimple** is a personal project created to explore vibe coding, experiment with AI-assisted development, and learn more about building software.

The goal is simple: provide an easy-to-use drawing application with useful tools without making it unnecessarily complicated.

---

## About the Project

CanvasSimple started as an experiment to see what I could build using AI-assisted development and vibe coding.

What began as a small idea gradually turned into a functional desktop drawing application. Throughout development, I worked on implementing features, testing functionality, fixing bugs, and improving the overall user experience.

This project is also an opportunity to learn more about JavaScript, frontend development, desktop applications, and working with AI as a development tool.

## Screenshots

Here is a look at CanvasSimple in action.

<div align="center">
  <img src="./canvassimple-preview.png" width="800" alt="CanvasSimple Application Preview">
  <p><i>CanvasSimple – Main application interface</i></p>
</div>

## Features

### Drawing Tools
- **Pencil** – Draw freely on the canvas.
- **Eraser** – Remove parts of your drawing.
- **Select** – Select, move, resize, copy, paste, and delete objects.
- **Fill** – Fill areas with color.
- **Rectangle** – Draw rectangular shapes.
- **Circle** – Draw circular and elliptical shapes.
- **Line** – Draw straight lines.
- **Color Picker** – Choose colors directly from the canvas.
- **Text Tool** – Add text with adjustable size, bold, and italic formatting.

### Colors & Customization
- Custom color selection.
- Built-in color palette.
- Add your own colors to the palette.
- Adjustable brush thickness.
- Custom canvas background color.
- Toggleable canvas grid.

### Canvas Controls
- Zoom in and out.
- Reset zoom.
- Fit drawing to the canvas.
- Clear the entire canvas with the Clear Canvas button.
- Confirmation prompt before clearing the canvas.
- Restore cleared drawings using Undo.
- Move and resize selected objects.
- Maintain proportions while resizing with Shift.

### Saving & Projects
- Export drawings as PNG images.
- Save projects as JSON files.
- Open previously saved projects.
- Import PNG, JPEG, and WebP images.
- Automatic local saving.

### Editing
- Undo and Redo.
- Copy and Paste selected objects.
- Delete selected objects.
- Keyboard shortcuts for common actions.

---

## How to Use

### 1. Drawing
Select the Pencil tool from the left toolbar and start drawing on the canvas.

You can change the drawing color and brush thickness from the toolbar.

### 2. Using Shapes
Choose Rectangle, Circle, or Line and drag across the canvas to create a shape.

### 3. Adding Text
Select the Text tool, click on the canvas, and enter your text. You can adjust its size and choose bold or italic formatting.

### 4. Selecting Objects
Choose the Select tool and click an object.

You can:
- Move objects around.
- Resize objects using the selection handles.
- Hold Shift while resizing to maintain proportions.
- Copy, paste, or delete selected objects.

### 5. Saving Your Work
Use the top toolbar to:
- **Save Project** – Save your work as a project file.
- **Open Project** – Open an existing project.
- **Export PNG** – Export your drawing as an image.
- **Open Image** – Import an image onto the canvas.

CanvasSimple also saves your work locally automatically.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` | Undo |
| `Ctrl + Y` | Redo |
| `Ctrl + C` | Copy selected object |
| `Ctrl + V` | Paste selected object |
| `Delete` / `Backspace` | Delete selected object |
| `Escape` | Deselect object |

---

## Technology Stack

CanvasSimple is built using:

- **HTML** – Application structure.
- **CSS** – Styling and user interface.
- **JavaScript** – Application logic and drawing functionality.
- **HTML Canvas API** – Rendering drawings and objects.
- **Tauri 2** – Desktop application framework.
- **Vite** – Development server and build tool.

---

## Running Locally

If you want to explore the source code or run CanvasSimple yourself:

### Prerequisites
- Node.js and npm
- Rust
- Microsoft C++ Build Tools (Windows)

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Reismousy/CanvasSimple.git
   ```

2. Navigate to the project folder:

   ```bash
   cd CanvasSimple
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development version:

   ```bash
   npm run tauri dev
   ```

   If the Tauri npm script is not configured, use:

   ```bash
   npx tauri dev
   ```

### Build the Application

To create a production desktop build:

```bash
npm run build
npx tauri build
```

The generated installers and bundles can be found inside:

```text
src-tauri/target/release/bundle/
```

---

## Development Journey

CanvasSimple is one of my first personal software development projects.

I wanted to experiment with **vibe coding** and understand how AI could help turn an idea into a working application.

Instead of focusing on building a large or complicated product, I wanted to create something small, practical, and functional.

During development, I experimented with:
- AI-assisted coding.
- Building a user interface from scratch.
- Working with JavaScript and the Canvas API.
- Debugging and fixing functionality.
- Turning a web-based project into a Windows desktop application with Tauri.
- Improving features through testing and iteration.

The project is a learning experience, and I hope to build on what I have learned in future projects.

---

## Project Goals

CanvasSimple is intentionally kept simple.

The focus is on having the essential drawing tools in a clean and lightweight desktop application rather than adding unnecessary complexity.

---

## Author

Created by **[Reismousy](https://github.com/Reismousy)**

GitHub Repository: [CanvasSimple](https://github.com/Reismousy/CanvasSimple)

---

*Built as a personal project and an experiment in vibe coding.*
