import { Composition } from 'remotion'
import { DetailedPreview } from './DetailedPreview'
import { MapPreview } from './MapPreview'

// Harta în mișcare: „HartaDetaliata” (cu cameră), „Harta” (încadrată ca în aplicație) și „Aliniere” (peste poza hărții oficiale, cu aleile OSM în albastru).
export const RemotionRoot = () => (
  <>
    <Composition id="Harta" component={MapPreview} durationInFrames={600} fps={30} width={1600} height={1200} defaultProps={{ underlay: false }} />
    <Composition id="Aliniere" component={MapPreview} durationInFrames={600} fps={30} width={1600} height={1200} defaultProps={{ underlay: true }} />
    <Composition id="HartaDetaliata" component={DetailedPreview} durationInFrames={900} fps={30} width={1600} height={1200} />
  </>
)
