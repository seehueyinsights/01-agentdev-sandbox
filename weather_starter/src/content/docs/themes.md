---
title: Weather Starter Themes
---

This document records the visual themes discussed for Weather Starter. Each theme describes the intended visual direction for the weather hero, location sidebar, forecasts, map, and metric cards.

## Theme list

### 1. Tropical Glass

A polished, humid-climate dashboard with a calm Singapore-inspired atmosphere.

- **Color:** Deep teal, aqua, and warm coral accents.
- **Typography:** Clean geometric sans-serif.
- **Cards:** Translucent glass with soft borders and blur.
- **Layout density:** Spacious, centered hero with roomy cards.

### 2. Monsoon Radar

A dramatic storm-monitoring interface focused on rain, wind, and changing conditions.

- **Color:** Navy, electric cyan, and warning amber.
- **Typography:** Condensed sans-serif with tabular numerals.
- **Cards:** Dark solid panels with thin technical dividers.
- **Layout density:** Information-dense with compact forecast rows.

### 3. Morning Newspaper

A friendly editorial weather briefing that feels like reading a beautifully designed daily paper.

- **Color:** Ivory, charcoal, faded blue, and sunny yellow.
- **Typography:** Serif headlines paired with neutral sans-serif body text.
- **Cards:** Flat paper-like sections with hairline rules.
- **Layout density:** Moderate, structured into clear editorial blocks.

### 4. Solar Atlas

A bright, data-led weather map aesthetic inspired by satellite imagery and sun paths.

- **Color:** Midnight blue, solar orange, cloud white, and lime highlights.
- **Typography:** Wide modern sans-serif with bold numeric temperatures.
- **Cards:** Crisp rectangular panels with subtle grid patterns.
- **Layout density:** Medium-high, emphasizing charts and geographic context.

### 5. Soft Forecast

A gentle, approachable experience designed to make weather data feel reassuring and effortless.

- **Color:** Powder blue, lavender, cream, and peach.
- **Typography:** Rounded humanist sans-serif.
- **Cards:** Large rounded corners, soft shadows, and minimal borders.
- **Layout density:** Airy, with generous spacing and fewer simultaneous metrics.

### 6. Weather Station

A tactile control-panel look inspired by physical meteorological instruments.

- **Color:** Moss green, cream, rust, and dark brown.
- **Typography:** Monospaced labels with sturdy sans-serif headings.
- **Cards:** Inset panels, beveled edges, and gauge-like accents.
- **Layout density:** Compact and organized, with strong alignment.

### 7. Coastal Resort

A relaxed, premium weather experience with the visual language of a boutique seaside hotel.

- **Color:** Sand, seafoam, navy, and terracotta.
- **Typography:** Elegant display serif paired with light sans-serif text.
- **Cards:** Low-contrast surfaces, rounded corners, and subtle shadows.
- **Layout density:** Spacious and image-like, with generous hero proportions.

### 8. Neon Night Radar

A high-contrast nighttime dashboard for users who want weather information to feel energetic and futuristic.

- **Color:** Black-purple, electric blue, magenta, and acid green.
- **Typography:** Futuristic sans-serif with large condensed numerals.
- **Cards:** Dark opaque surfaces with neon edge highlights.
- **Layout density:** Dense and dashboard-like, with compact side navigation.

### 9. Botanical Rain

A nature-forward theme connecting rainfall and temperature to lush tropical growth.

- **Color:** Forest green, leaf green, mist, and muted yellow.
- **Typography:** Organic humanist sans-serif.
- **Cards:** Matte green surfaces with botanical line motifs.
- **Layout density:** Moderate, with comfortable vertical rhythm.

### 10. Minimal Instrument

A quiet, premium interface where the current temperature and condition dominate everything else.

- **Color:** Near-white or charcoal with one weather accent color.
- **Typography:** Oversized lightweight sans-serif with restrained labels.
- **Cards:** Almost borderless, using spacing instead of containers.
- **Layout density:** Very sparse, with progressive disclosure for details.

### 11. Civic Data

A trustworthy public-information dashboard emphasizing accuracy, legibility, and local utility.

- **Color:** White, ink, civic blue, and alert red.
- **Typography:** Highly legible neutral sans-serif with a strong numeric hierarchy.
- **Cards:** Rectangular bordered modules with clear section headers.
- **Layout density:** High, optimized for scanning many locations quickly.

### 12. Hazy Gradient

A dreamy atmospheric design where the background shifts subtly with the current weather.

- **Color:** Gradient skies in blue, lilac, peach, and gray with white text.
- **Typography:** Elegant light sans-serif with generous line spacing.
- **Cards:** Translucent gradient overlays and soft shadows.
- **Layout density:** Medium and visually calm.

### 13. Retro Forecast

A playful 1970s-inspired weather service with warmth, personality, and memorable color blocking.

- **Color:** Avocado, mustard, burnt orange, cream, and brown.
- **Typography:** Rounded retro display face with simple sans-serif labels.
- **Cards:** Chunky borders, flat fills, and pill-shaped controls.
- **Layout density:** Moderate, with strong visual grouping.

### 14. Aviation Weather

A precise travel-oriented weather interface inspired by flight instruments and airport displays.

- **Color:** Graphite, runway white, signal yellow, and aviation blue.
- **Typography:** Condensed sans-serif, uppercase metadata, and tabular numerals.
- **Cards:** Squared panels, segmented controls, and technical rules.
- **Layout density:** High, prioritizing quick comparison between locations.

### 15. Rainy Window

An immersive, cinematic theme that evokes checking the weather from indoors during a rainstorm.

- **Color:** Blue-gray, slate, muted cyan, and warm window-light amber.
- **Typography:** Soft modern sans-serif with thin weights.
- **Cards:** Frosted translucent surfaces with subtle blur or texture.
- **Layout density:** Spacious, with a large atmospheric hero and compact supporting data.

## Current selector themes

The theme selector currently includes these themes:

- Apple — the original visual design
- Tropical Glass
- Monsoon Radar
- Rainy Window
- Morning Newspaper
- Solar Atlas
- Soft Forecast
- Weather Station
- Coastal Resort
- Neon Night Radar
- Botanical Rain
- Minimal Instrument
- Civic Data

The following themes remain documented for future implementation:

- Hazy Gradient
- Retro Forecast
- Aviation Weather

## Shared design considerations

- Preserve the existing weather data, map, add-location flow, refresh behavior, and backend API across themes.
- Keep temperature values, forecast ranges, weather condition labels, and location selection visually prominent.
- Ensure contrast remains accessible when switching between dark, light, and translucent surfaces.
- Use tabular numerals for temperatures, ranges, times, and measurements where comparison matters.
- Keep the sidebar useful for scanning and switching locations without changing its behavior.
- Treat the map as a supporting geographic context rather than replacing the primary weather summary.
- Keep the theme selector in the scrolling weather content region so it scrolls away with the page instead of remaining pinned over the interface.
- Persist the selected theme independently from weather data and API state.
- Prefer theme-specific color, typography, surface, and density changes over duplicating application logic.

