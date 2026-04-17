# LunarTidesSim Renderer Spec

## Purpose
`LunarTidesSim` is a data-driven renderer for tidal diagrams. The renderer consumes rows from the `LunarTidesSim` and `Colours` tables plus a global `MasterRotation` value, then produces resolved drawable primitives for SVG or canvas rendering.

## Inputs

### Tables
- `LunarTidesSim`: one row per renderable object
- `Colours`: lookup table for colour names to hex codes

### Runtime variables
- `MasterRotation`: canonical state in degrees and may exceed `360`
- `DisplayRotation`: `MasterRotation mod 360`
- `DateTime`: derived from `MasterRotation`, formatted as `DDD-HH:MM`

## Canonical time rules
- `MasterRotation` is the source of truth
- `1 day = 360 degrees`
- `DateTime` is derived from `MasterRotation`
- If a user edits `DateTime`, convert it back to `MasterRotation`

### Conversion formulas
- `totalDays = floor(MasterRotation / 360)`
- `dayDegrees = MasterRotation mod 360`
- `minutesInDay = dayDegrees / 360 * 1440`
- `fractionalDay = (hours * 60 + minutes) / 1440`
- `MasterRotation = (days + fractionalDay) * 360`

## Object model

### Object resolution order
1. Load all objects.
2. Load colours into a name-to-hex lookup map.
3. Resolve each object's anchor position.
4. Compute visibility from `DisplayRotation`.
5. Compute object angle and position.
6. Sort visible objects by `LayerOrder`.
7. Convert each object into a drawable primitive.
8. Render primitive and label.

### Anchor rules
- If `Anchor` is `null`, the anchor is canvas origin `(0,0)`
- If `Anchor` is another object name, the object is positioned relative to that object's resolved position
- Anchors must be resolvable without cycles

## Geometry rules

### Derived values
For each object:
- `displayRotation = ((MasterRotation % 360) + 360) % 360`
- `objectAngle = InitialRotation + (RotationRate * MasterRotation)`

### Position resolution
1. Resolve the anchor point as `anchorX, anchorY`
2. Resolve orbit position:
   - `orbitX = anchorX + OrbitRadius * cos(objectAngleRadians)`
   - `orbitY = anchorY + OrbitRadius * sin(objectAngleRadians)`
3. Rotate local offset `(X, Y)` by `objectAngle`
4. Apply rotated local offset:
   - `finalX = orbitX + rotatedX`
   - `finalY = orbitY + rotatedY`

### Visibility rules
Normal range:
- visible if `displayRotation >= VisibleFrom` and `displayRotation <= VisibleTo`

Wraparound range:
- if `VisibleFrom > VisibleTo`, visible if
  `displayRotation >= VisibleFrom` or `displayRotation <= VisibleTo`

## Shape contracts

### Point
- rendered at `finalX, finalY`
- label defaults to `Name`

### Line
- starts at resolved orbit position
- angle is `objectAngle`
- `Dim1 = length`
- `Dim2` ignored
- endpoint:
  - `x2 = orbitX + Dim1 * cos(objectAngleRadians)`
  - `y2 = orbitY + Dim1 * sin(objectAngleRadians)`

### Circle
- centered at `finalX, finalY`
- `Dim1 = radius`
- `Dim2` ignored

### Ellipse
- centered at `finalX, finalY`
- `Dim1 = semi-major axis`
- `Dim2 = semi-minor axis`
- rotated by `objectAngle`

### Rectangle
- centered at `finalX, finalY`
- `Dim1 = width`
- `Dim2 = height`
- rotated by `objectAngle`
- `ExtraText` displayed inside using `TextAlign`

### Image
- centered at `finalX, finalY`
- `Dim1 = width`
- `Dim2 = height`
- source from `ImageUrl`
- rotated by `objectAngle`

## Styling rules
- `Colour` stores a name from the `Colours` table
- resolved hex code is read from `Colours.ColourCode`
- `FillStyle` controls fill application
- `StrokeStyle` controls outline style
- `StrokeWidth` controls outline thickness
- `Transparency` is stored as `1` to `100` and should be converted to renderer opacity by dividing by `100`

## Label rules
- label text defaults to `Name`, except `Rectangle` may use `ExtraText` internally as content
- `LabelVisible` controls whether the label is shown
- `LabelDx` and `LabelDy` apply positional nudges after geometry resolution
- `TextAlign` controls label alignment for rectangles and optional label rendering elsewhere

## Validation requirements
- `Name` must be unique
- `Anchor` must be null or reference another valid object
- `Shape`, `FillStyle`, `StrokeStyle`, and `TextAlign` must be constrained to allowed values
- `Transparency` must be between `1` and `100`
- `LayerOrder` should be between `0` and `99`
- `Colour` should exist in `Colours`
- `ImageUrl` is required when `Shape = Image`

## Renderer output contract
The renderer should produce:
- resolved geometry for each object
- a list of drawable primitives
- optional label metadata
- layer order and styling metadata needed by the final SVG/canvas layer

Suggested output fields:
- `objectName`
- `primitive`
- `label`
- `layerOrder`
- `transparency`
- `fillStyle`
- `strokeStyle`
- `strokeWidth`
- `colourCode`

## Initial object set
- `Canvas`
- `TimePanel`
- `Earth`
- `EarthMeridian`
- `EarthOrbit`
- `Sun`
- `SunMeridian`
- `SunOrbit`
- `SunBulge`
- `Moon`
- `MoonMeridian`
- `MoonOrbit`
- `MoonBulge`
- `CombinedBulge`
- `EstablishmentMeridian`
- `MoonPhasePanel`
- `InfoPanel`
