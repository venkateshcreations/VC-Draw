# VC-Draw — Professional Offline Diagramming Desktop Application
> **Create. Connect. Visualize.**

<p align="center">
  <img src="public/logo.svg" alt="VC-Draw Logo" width="128" height="128" />
</p>

<p align="center">
  <a href="https://github.com/venkateshcreations/VC-Draw">GitHub Repository</a> ·
  <a href="https://venkateshcreations.github.io/VC-Draw/">Marketing Website</a> ·
  <a href="https://venkateshcreations.github.io/portfolio/">Creator Portfolio</a>
</p>

---

## 🌟 Product Vision

**VC-Draw** is a production-quality, standalone Windows desktop diagramming and visual collaboration application engineered as an independent open-source alternative to diagrams.net (draw.io).

Built with **Electron**, **React 19**, **TypeScript**, **Tailwind CSS**, and **maxGraph** (`@maxgraph/core`), VC-Draw provides a smooth, responsive, professional productivity experience that operates **100% offline** with zero telemetry, zero cloud dependencies, and complete data privacy.

---

## 📸 Application Screenshots

| Diagramming & CI/CD Pipeline | Whiteboard & Sticky Notes |
|---|---|
| ![VC-Draw Diagramming Workspace](webpage/images/img-1.png) | ![VC-Draw Whiteboard Mode](webpage/images/img-5.png) |

| Template Gallery | Offline Quick Start |
|---|---|
| ![VC-Draw Template Gallery](webpage/images/img-4.png) | ![VC-Draw Welcome Screen](webpage/images/img-0.png) |

---

## 🚀 Key Highlights & Capabilities

### 1. Diagramming Engine (`maxGraph` + SVG Renderer)
- **maxGraph Core**: Integration with `@maxgraph/core` alongside a custom high-precision SVG canvas renderer for vector rendering, geometry transformations, and XML serialization.
- **Rich Shapes**: Rectangles, rounded boxes, circles, ellipses, diamonds (decisions), triangles, hexagons, cylinders (databases), clouds, actors, callouts, stars, and containers.
- **Smart Connectors**: Straight, orthogonal, elbow, curved, and entity-relationship connectors with magnetic cardinal anchor snapping, customizable arrowheads, and quick-connect floating shapes.
- **Canvas Controls**: Infinite pan and smooth zoom (10% to 500%), pixel/metric rulers, snap-to-grid, alignment guides, rubberband marquee selection, Navigator minimap, and 8-point resize/rotation handles.

### 2. Interactive Whiteboard Mode
- **Dual Workspace**: Switch seamlessly between **Diagram** and **Whiteboard** modes from the floating canvas switcher.
- **Freehand & Annotation Tools**: Smooth Pen, Highlighter, Stroke Eraser, Laser Pointer, and color-coded Sticky Notes.

### 3. Built-in Shape Libraries (36 Categories)
- **General & Flowchart**: Standard flowchart symbols, start/end terminators, decisions, documents, and subroutines.
- **Software & Architecture**: UML 2.5 (Class, Sequence, Packages), BPMN 2.0 (Events, Tasks, Gateways), and ER Diagrams (Entities, Relations, Attributes).
- **Cloud & DevOps**: Kubernetes pods, Docker containers, AWS, Azure, Google Cloud infrastructure nodes, and API gateways.
- **Network & Hardware**: Routers, core switches, firewalls, servers, racks, and workstations.
- **Personal Libraries**: Scratchpad for storing frequently used elements and user-defined custom libraries.

### 4. Formatting, Multi-Page & Auto-Layout
- **Vector Styling & Typography**: Custom fill/gradient colors, stroke colors/widths/patterns, opacity, corner radius, drop shadows, font family/size/style, and text alignment.
- **Arrange & Geometry**: Z-order controls, smart alignments, horizontal/vertical distribution, and grouping/ungrouping.
- **Multi-Page & Multi-Layer**: Tabbed multi-page documents and layer visibility/locking/reordering.
- **Automatic Layouts**: **Horizontal**, **Vertical**, **Grid**, and **Radial** diagram organization.
- **Template Gallery**: 12 built-in offline templates covering Flowcharts, CI/CD Pipelines, Cloud Microservices, AWS Serverless, Zero-Trust Security, ER Schemas, Mind Maps, and more.

### 5. Interoperability & Formats
- **draw.io Compatibility**: Import and export `.drawio` / `.xml` documents.
- **Mermaid & CSV Import**: Parse Mermaid flowchart syntax (`graph TD`, `flowchart LR`) and tabular CSV datasets into connected nodes and edges.
- **Export System**: High-resolution **PNG** / **JPEG** (up to 4x scale), scalable **SVG**, **PDF** (`jsPDF`), standalone **HTML**, **JSON**, and native **.vcdraw**.

### 6. Strict Offline Security
- **No Cloud Required**: Works entirely disconnected from the internet.
- **Zero Telemetry**: No tracking, analytics, or external API dependencies.
- **Local Persistence**: Atomic local filesystem reads/writes via Electron IPC bridges.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Desktop Runtime** | Electron 34 with context isolation |
| **Frontend Framework** | React 19 + TypeScript |
| **Diagram Engine** | maxGraph (`@maxgraph/core` v0.11) + Custom SVG Engine |
| **State Management** | Zustand 5 |
| **Styling** | Tailwind CSS 3 |
| **Icons** | Lucide React |
| **PDF Generation** | jsPDF |
| **Testing** | Vitest |
| **Packaging** | Electron Builder (Windows NSIS Installer + Portable) |

---

## ⌨️ Productivity Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + N` | New Blank Diagram |
| `Ctrl + O` | Open / Import Diagram |
| `Ctrl + S` | Save Diagram (`.vcdraw`) |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Ctrl + C` / `Ctrl + V` | Copy / Paste |
| `Ctrl + X` | Cut Selected Elements |
| `Ctrl + D` | Duplicate Selected |
| `Delete` / `Backspace` | Delete Selected |
| `Ctrl + A` | Select All on Active Page |
| `Ctrl + G` / `Ctrl + Shift + G` | Group / Ungroup Selected |
| `Ctrl + +` / `Ctrl + -` / `Ctrl + 0` | Zoom In / Out / Actual Size |
| `Space + Drag` | Pan Canvas Freely |
| `F1` | Keyboard Shortcuts Reference |

---

## 📦 Building and Packaging

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)

### Development
```bash
# Install dependencies
npm install

# Run in browser dev mode
npm run dev

# Run Electron desktop development app
npm run electron:dev
```

### Testing & Production Build
```bash
# Run unit & integration test suite
npm run test

# Type-check and build production bundle
npm run build
```

### Packaging Windows Installer
```bash
# Build production bundle and package Windows installer (NSIS & Portable)
npm run electron:build
```

The compiled binaries will be output to the `release/` directory:
- `release/VC-Draw Setup 1.0.0.exe` (Windows NSIS Installer)
- `release/VC-Draw 1.0.0.exe` (Portable Windows Executable)

---

## 📁 Repository Structure

```text
VC-Draw/
├── build/          # Windows application icons (icon.ico, icon.png)
├── electron/       # Electron main process & preload IPC bridge
├── public/         # Static assets (logo.svg, icon.png)
├── src/            # React + TypeScript application source
├── tests/          # Vitest test suite
└── webpage/        # Marketing website & app screenshots (GitHub Pages)
```

---

## 👥 Credits & Design Leadership

- **Creative UX Director, AI-Native UX Architect, Design Director**: [Venkatesh Ammireddy](https://venkateshcreations.github.io/portfolio/)
- **Repository**: [https://github.com/venkateshcreations/VC-Draw](https://github.com/venkateshcreations/VC-Draw)
- **Website**: [https://venkateshcreations.github.io/VC-Draw/](https://venkateshcreations.github.io/VC-Draw/)

---

## 📄 License
Licensed under the **MIT License**.
