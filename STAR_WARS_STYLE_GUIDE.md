# Star Wars UI - Quick Reference Guide

## 🎨 Color Reference

```css
/* Primary Colors */
--cyan-primary: #00d4ff;
--blue-deep: #0088ff;
--green-neon: #00ff88;
--red-alert: #ff4444;

/* Backgrounds */
--space-dark: #0a0e27;
--space-mid: #0f1429;
--space-light: #1a1f3a;
--panel-bg: rgba(15, 20, 50, 0.8);

/* Text */
--text-primary: #e0e6ff;
--text-secondary: rgba(224, 230, 255, 0.8);
--text-muted: rgba(224, 230, 255, 0.5);

/* Effects */
--glow-primary: rgba(0, 212, 255, 0.6);
--border-glow: rgba(0, 212, 255, 0.3);
```

## 📐 Clip-Path Patterns

```css
/* Small elements (buttons, badges) */
clip-path: polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px));

/* Medium elements (inputs, cards) */
clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));

/* Large elements (cards, panels) */
clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));

/* Extra large (modals, major panels) */
clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px));
```

## 🎯 Common Component Styles

### Button
```css
padding: 14px 24px;
background: linear-gradient(135deg, rgba(0, 136, 255, 0.4), rgba(0, 212, 255, 0.3));
color: #00d4ff;
border: 2px solid #00d4ff;
font-family: 'Rajdhani', sans-serif;
font-weight: 700;
letter-spacing: 1px;
text-transform: uppercase;
transition: all 0.3s;
```

### Card
```css
background: linear-gradient(135deg, rgba(15, 20, 50, 0.8), rgba(20, 30, 60, 0.6));
border: 2px solid rgba(0, 212, 255, 0.3);
backdrop-filter: blur(10px);
transition: all 0.3s;
```

### Input
```css
padding: 14px 18px;
border: 2px solid rgba(0, 212, 255, 0.4);
background: rgba(15, 20, 50, 0.6);
color: #e0e6ff;
font-family: 'Rajdhani', sans-serif;
```

### Header Text
```css
font-family: 'Orbitron', sans-serif;
font-weight: 900;
color: #00d4ff;
letter-spacing: 3px;
text-transform: uppercase;
text-shadow: 0 0 20px rgba(0, 212, 255, 0.8);
```

## ✨ Hover Effects

### Glow on Hover
```css
element:hover {
  border-color: #00d4ff;
  box-shadow: 0 0 25px rgba(0, 212, 255, 0.6);
  transform: translateY(-2px);
}
```

### Sweep Effect
```css
element::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent);
  transition: left 0.5s;
}

element:hover::before {
  left: 100%;
}
```

## 🎬 Animations

### Fade In (for modals)
```css
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

### Starfield Movement
```css
@keyframes stars {
  0% { transform: translate(0, 0); }
  100% { transform: translate(-50%, -50%); }
}
```

### Scanline Pulse
```css
@keyframes scanline {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
```

## 📱 Grid Layouts

### Character Grid
```css
display: grid;
grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
gap: 24px;
```

### Responsive Breakpoints
- Mobile: `minmax(250px, 1fr)` - 1 column
- Tablet: `minmax(280px, 1fr)` - 2-3 columns
- Desktop: `minmax(300px, 1fr)` - 3-4 columns

## 🔤 Typography Scale

```css
/* Headers */
h1: 28px (Orbitron, 900)
h2: 24px (Orbitron, 700)
h3: 20px (Orbitron, 700)

/* Body */
p: 15px (Rajdhani, 500)
small: 13px (Rajdhani, 400)
label: 14px (Rajdhani, 600)

/* UI Elements */
button: 14px (Rajdhani, 700)
input: 14px (Rajdhani, 500)
badge: 13px (Rajdhani, 600)
```

## 🎨 Usage Examples

### Creating a Star Wars Card
```html
<div class="sw-card">
  <h3 class="sw-card-title">TITLE</h3>
  <p class="sw-card-text">Content here</p>
  <button class="btn">ACTION</button>
</div>
```

```css
.sw-card {
  background: linear-gradient(135deg, rgba(15, 20, 50, 0.8), rgba(20, 30, 60, 0.6));
  border: 2px solid rgba(0, 212, 255, 0.3);
  padding: 24px;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
  backdrop-filter: blur(10px);
  transition: all 0.3s;
}

.sw-card:hover {
  border-color: #00d4ff;
  box-shadow: 0 0 30px rgba(0, 212, 255, 0.5);
  transform: translateY(-5px);
}

.sw-card-title {
  font-family: 'Orbitron', sans-serif;
  font-size: 18px;
  font-weight: 700;
  color: #00d4ff;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
  margin-bottom: 12px;
}

.sw-card-text {
  font-family: 'Rajdhani', sans-serif;
  color: rgba(224, 230, 255, 0.8);
  margin-bottom: 16px;
}
```

## 🛠️ Utility Classes

### Spacing
```css
.p-sm { padding: 12px; }
.p-md { padding: 24px; }
.p-lg { padding: 40px; }

.m-sm { margin: 12px; }
.m-md { margin: 24px; }
.m-lg { margin: 40px; }
```

### Flex
```css
.flex { display: flex; }
.flex-col { flex-direction: column; }
.flex-center { align-items: center; justify-content: center; }
.gap-sm { gap: 8px; }
.gap-md { gap: 16px; }
.gap-lg { gap: 24px; }
```

### Text
```css
.text-glow { text-shadow: 0 0 10px rgba(0, 212, 255, 0.8); }
.text-upper { text-transform: uppercase; }
.text-center { text-align: center; }
```

## 🎯 Design Principles

1. **Consistency**: Use the same clip-path pattern size for similar elements
2. **Hierarchy**: Larger glows for more important elements
3. **Contrast**: Always maintain readability with sufficient contrast
4. **Animation**: Keep transitions smooth (0.3s is standard)
5. **Spacing**: Use 8px grid (8px, 16px, 24px, 32px, 40px)
6. **Borders**: Always use rgba with transparency for depth
7. **Shadows**: Layer multiple glows for depth (box-shadow with multiple values)

## 🌟 Special Effects

### Holographic Text
```css
.holographic {
  background: linear-gradient(45deg, #00d4ff, #0088ff, #00ff88);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: shimmer 3s linear infinite;
}

@keyframes shimmer {
  0% { background-position: 0% 50%; }
  100% { background-position: 100% 50%; }
}
```

### Energy Border
```css
.energy-border {
  position: relative;
  border: 2px solid rgba(0, 212, 255, 0.5);
}

.energy-border::before {
  content: '';
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  background: linear-gradient(45deg, transparent, rgba(0, 212, 255, 0.3), transparent);
  opacity: 0;
  transition: opacity 0.3s;
  z-index: -1;
}

.energy-border:hover::before {
  opacity: 1;
}
```

This guide provides all the building blocks needed to maintain and extend the Star Wars theme! 🚀
