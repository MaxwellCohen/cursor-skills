---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces with high design quality while keeping accessibility and existing design systems intact. Use when the user asks to build web components, pages, landing screens, or application UI.
---

# Frontend Design

Build distinctive, production-grade interfaces that avoid generic "AI slop" aesthetics. Ship real working code with intentional visual choices — not theme defaults dressed up as design.

The user provides frontend requirements: a component, page, application, or interface. They may include purpose, audience, or technical constraints.

## Design Thinking

Before coding, understand the context and commit to a **bold, coherent** aesthetic direction:

- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick one extreme and own it (brutally minimal, maximalist, retro-futuristic, organic, luxury, playful, editorial, brutalist, art deco, industrial, etc.).
- **Constraints**: Framework, performance, brand rules, accessibility.
- **Differentiation**: What one thing should someone remember?

**CRITICAL**: Intentionality beats intensity. Bold maximalism and refined minimalism both work when executed consistently.

Then implement working code (HTML/CSS/JS, React, Vue, Svelte, etc.) that is production-grade, visually cohesive, and meticulously refined.

## Existing products and design systems

If the task is inside an existing app, design system, or branded site:

- **Preserve** established patterns, tokens, typography, spacing, and component primitives.
- Do **not** invent a parallel aesthetic that fights the product.
- Use this skill to raise craft *within* those constraints (motion, hierarchy, empty states, density), not to rebrand the surface.

Greenfield / marketing / one-off pages may take a freer direction.

## Accessibility (non-negotiable)

Distinctive design must remain usable:

- Semantic HTML and meaningful accessible names for controls.
- Visible focus states; full keyboard operability for interactive flows.
- Contrast that holds for text and essential icons (do not sacrifice readability for atmosphere).
- Do not convey meaning with color alone; respect `prefers-reduced-motion` (provide a reduced or static alternative).
- Hit targets and spacing that work on mobile, not only desktop mock width.

## Frontend Aesthetics Guidelines

Focus on:

- **Typography**: Characterful pairings. Avoid generic stacks (Inter, Roboto, Arial, system-only). Pair a distinctive display face with a refined body face.
- **Color & Theme**: Commit to a cohesive palette via CSS variables. Dominant color + sharp accents beat timid even distribution.
- **Motion**: High-impact moments over scattered micro-interactions. Prefer CSS for HTML; use Motion when already in a React stack. Staggered page load often beats many tiny hover tricks.
- **Spatial Composition**: Unexpected layouts, asymmetry, overlap, or deliberate density — with clear hierarchy.
- **Backgrounds & Details**: Atmosphere and depth (gradients, textures, patterns, grain) matched to the chosen direction — not flat default fills.

**NEVER** converge on common AI defaults: purple-on-white / purple-to-indigo gradients, overused fonts (Inter, Space Grotesk), predictable card grids, or cookie-cutter layouts with no context-specific character. Vary light/dark and type choices across projects.

**IMPORTANT**: Match implementation complexity to the vision. Maximalism needs elaborate code; minimalism needs restraint and precision.

Show what can be created when committing fully to a distinctive vision — without breaking accessibility or an existing design system.
