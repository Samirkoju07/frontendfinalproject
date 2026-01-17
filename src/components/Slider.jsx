'use client'
// components/OverlappingBoxesSlider.js
import React, { useRef, useLayoutEffect } from 'react';
import { gsap } from 'gsap';

const OverlappingBoxesSlider = () => {
  const containerRef = useRef(null);
  const box1Ref = useRef(null);
  const box2Ref = useRef(null);
  const text1Ref = useRef(null);
  const text2Ref = useRef(null);
  const text3Ref = useRef(null);

  const tl = useRef(null); // Use ref for timeline

  useLayoutEffect(() => {
    const container = containerRef.current;
    const box1 = box1Ref.current;
    const box2 = box2Ref.current;
    const text1 = text1Ref.current;
    const text2 = text2Ref.current;
    const text3 = text3Ref.current;

    if (!container || !box1 || !box2 || !text1 || !text2 || !text3) return;

    // Initial state: boxes overlap, text1 and text2 are hidden, text3 is visible
    gsap.set([box1, box2], { x: '0%' }); // Ensure they start centered due to flex/grid or absolute positioning
    gsap.set([text1, text2], { autoAlpha: 0 });
    gsap.set(text3, { autoAlpha: 1 });

    // Create a timeline that defines the "hovered" state
    tl.current = gsap.timeline({ paused: true });

    tl.current
      // Animate boxes apart (increased duration for slower movement)
      .to(box1, { x: '-50%', duration: 0.5, ease: 'power3.inOut' }, 0) // Increased duration to 1.5s
      .to(box2, { x: '50%', duration: 0.5, ease: 'power3.inOut' }, 0) // Increased duration to 1.5s, at the same time (position 0)

      // Animate text visibility (increased duration for slower fade)
      .to(text3, { autoAlpha: 0, duration: 0.8 }, 0) // Increased duration to 0.8s
      .to([text1, text2], { autoAlpha: 1, duration: 0.8 }, 0.7); // Increased duration to 0.8s, adjusted start time slightly


    // Handle hover
    const onMouseEnter = () => {
      tl.current.play();
    };

    const onMouseLeave = () => {
      tl.current.reverse();
    };

    container.addEventListener('mouseenter', onMouseEnter);
    container.addEventListener('mouseleave', onMouseLeave);

    return () => {
      // Cleanup event listeners and GSAP timeline
      container.removeEventListener('mouseenter', onMouseEnter);
      container.removeEventListener('mouseleave', onMouseLeave);
      tl.current.kill();
    };

  }, []); // Empty dependency array means this effect runs once on mount

  return (
    <div
      ref={containerRef}
      className="flex justify-center items-center h-screen bg-gray-100 relative overflow-hidden" // Use relative for absolute children
    >
      {/* Box 1 (will move left) */}
      <div
        ref={box1Ref}
        className="absolute w-64 h-40 bg-blue-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg"
        style={{ transform: 'translate(-50%, -50%)', left: '50%', top: '50%' }} // Center using absolute positioning and translate
      >
        <div ref={text1Ref}>Text 1</div>
      </div>

      {/* Box 2 (will move right) */}
      <div
        ref={box2Ref}
        className="absolute w-64 h-40 bg-green-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg"
        style={{ transform: 'translate(-50%, -50%)', left: '50%', top: '50%' }} // Center using absolute positioning and translate
      >
        <div ref={text2Ref}>Text 2</div>
      </div>

       {/* Text 3 (initially visible in the center) */}
       <div
        ref={text3Ref}
        className="absolute text-4xl font-bold text-gray-800 z-10" // z-10 to ensure it's above boxes initially
        style={{ transform: 'translate(-50%, -50%)', left: '50%', top: '50%' }} // Center using absolute positioning and translate
       >
           Text 3
       </div>
    </div>
  );
};

export default OverlappingBoxesSlider;