# UX structure and visual foundation

## Portfolio problem

An imagery analyst or disaster-response reviewer needs to answer one spatial question at a time. For TerraLens, a useful walkthrough is to find a place, locate observations before and after an event, compare what is visibly different, and assess which evidence supports an impact statement. These roles and tasks are design hypotheses to validate in research.

## Workspace structure

| Workspace area | Purpose |
| --- | --- |
| Map | Keep the area and camera stable during exploration. Put scale, navigation, legend and active-scene credit near the evidence they describe. |
| Scene inspector | Select or replace an observation. Show source, acquisition time and sensor details near the selection. Let users recover without losing the active map. |
| History | Browse observations in acquisition order. Pair the visual timeline with a keyboard-operable list. Differentiate a date with zero matching observations from a request failure. |
| Comparison | Pin candidate and reference scenes. Default to synchronized side-by-side views, with swipe as a secondary view. Give the divider keyboard controls, label both inputs and retain an alternative mode if drag gestures are inconvenient. |
| Impact | Present flood extent or exposure as a sourced layer with a method and observation time. Keep the legend visible when the layer is on. Give unknown or unobserved areas a hatch and text label. |

On wide screens, keep the map as the main surface beside a contextual inspector. On narrow screens, put the inspector in normal reading order below the map. Test a collapsible sheet with keyboard and touch users before adopting it. Avoid persistent panels that obscure coordinates, attribution or the active scene.

## Interaction and state

- **Empty.** Explain what is missing and offer the next relevant action, such as importing a scene. For filtered catalogs, let the user broaden the date range or area.
- **Loading.** Name the scene or query being prepared and preserve the last usable map.
- **Error.** State which action failed and give a specific recovery step. Preserve valid inputs and working comparison slots. Provider availability is separate from absence of observations.
- **Coverage.** Distinguish data, no coverage and uncertain classifications. A transparent pixel can mean nodata. It cannot establish dry land.
- **Evidence.** Place acquisition date, sensor and attribution in the workspace. Label a verified observation, a derived estimate and a clearly disclosed demonstration fixture by their actual provenance. Reserve the term flood extent for a documented observation or a method with appropriate validation.
- **Keyboard and touch.** Keep map controls reachable, use visible focus, preserve focus when panels change, provide text for legends and interaction outcomes, and offer non-map paths to inspect the evidence. Use 44 px touch targets for primary actions and honor reduced-motion preferences.

## Provisional visual system

The interface uses quiet, dark surfaces so imagery can carry contrast. Mint marks actions and focus. Keep interface status colors independent from map legends. Use tabular numerals for timestamps and coordinates once the font stack is selected. Use color with labels, patterns or shape so the meaning survives grayscale and color vision differences.

| Figma semantic variable | Client token | Current role |
| --- | --- | --- |
| Surface / Workspace | `background` | Header and app background |
| Surface / Inspector | `surface` | Inspector and map provenance |
| Surface / Map | `map-surface` | Canvas underneath evidence layers |
| Text / Default and Secondary | `foreground`, `muted` | Labels and supporting details |
| Border / Divider and Input | `line`, `input` | Region separation and input outline |
| Action / Primary and Focus | `primary`, `ring` | Action and keyboard focus |
| Text / Error | `error-text` | Readable explanation of failure |

Current styles establish layout, focus and hierarchy for testing. Compare alternatives in Figma before finalizing type, contrast, density, iconography or map ramps.

## Figma workflow and research gates

1. Set up **Research**, **Flows**, **Foundations**, **Components**, and **Prototype** pages. Record the four research tasks and collect observations with participant permission. Start with the time it takes people to locate scene provenance, choose a comparison pair, and explain the difference between no coverage and no observed flooding.
2. Prototype the find, compare and interpret flow at desktop and mobile widths using verified images. Ask participants to explain what they can conclude from a documented optical scene and a documented SAR scene. Record uncertain or incorrect interpretations and revise labels and legends.
3. Promote the tested values to semantic variables. Write component variants for file import, scene row, comparison slot, legend and provider status. Include keyboard focus, loading, failure and no-coverage states alongside the happy path.
4. Map stable variables and component states to Tailwind and shadcn/ui. Document imagery sources and accepted attribution before shipping a public prototype. Use this repository's screenshots as implementation evidence and refresh them as the workspace evolves.
