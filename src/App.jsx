import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { Loader } from './components/Loader'
import { Hero } from './components/Hero'
import { StorySection } from './components/StorySection'
import { Invitation } from './components/Invitation'
import { SaveTheDate } from './components/SaveTheDate'
import { Venue } from './components/Venue'
import { AsoEbi } from './components/AsoEbi'
import { Album } from './components/Album'
import { usePinnedNamesJourney } from './lib/pinnedNames'

gsap.registerPlugin(ScrollTrigger)
// Phones: don't recalculate every scroll position when the browser's toolbar
// slides away mid-scroll (that recalculation is a visible hitch).
ScrollTrigger.config({ ignoreMobileResize: true })
// ScrollTrigger keeps its own memory of scroll positions; turn that off too.
ScrollTrigger.clearScrollMemory('manual')

export default function App() {
  const [loading, setLoading] = useState(true)
  // The hero's name and monogram; the loader lands its copies on these exact spots.
  const nameRef = useRef(null)
  const logoRef = useRef(null)
  // ANNE and EBUKA stay pinned to the sides all the way to the end of the page.
  usePinnedNamesJourney(nameRef)

  // Smooth scrolling (Lenis), driven by GSAP's ticker so ScrollTrigger stays in sync.
  // Starts once the loader has finished.
  useEffect(() => {
    if (loading) return
    window.scrollTo(0, 0)
    const lenis = new Lenis({ lerp: 0.09 })
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    ScrollTrigger.refresh()
    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [loading])

  return (
    <>
      {loading && (
        <Loader nameRef={nameRef} logoRef={logoRef} onComplete={() => setLoading(false)} />
      )}
      <Hero nameRef={nameRef} logoRef={logoRef} loading={loading} />
      <StorySection pinnedRef={nameRef} />
      <Invitation />
      <SaveTheDate />
      <Venue />
      <AsoEbi />
      <Album nameRef={nameRef} settled={!loading} />
    </>
  )
}
