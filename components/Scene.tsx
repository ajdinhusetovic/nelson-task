"use client";

import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Grid,
  Environment,
  PerspectiveCamera,
  OrthographicCamera,
} from "@react-three/drei";
import { useState, useEffect } from "react";
import { CabinetModel } from "./Model";
import { db } from "@/lib/firebase";
import { getDocs, collection } from "firebase/firestore";

interface CabinetData {
  id: string;
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

export default function Scene() {
  const [view2D, setView2D] = useState(false);
  const [modelsData, setModelsData] = useState<CabinetData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "models"));
        const data = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as CabinetData[];

        setModelsData(data);
      } catch (error) {
        console.error("Error loading:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchModels();
  }, []);

  if (loading)
    return (
      <div className="h-screen w-screen bg-gray-900 text-white flex items-center justify-center font-sans">
        Loading 3D Scene
      </div>
    );

  return (
    <div className="w-full h-screen bg-gray-900 relative">
      <button
        onClick={() => setView2D(!view2D)}
        className="absolute top-5 left-5 z-10 bg-white hover:bg-gray-100 text-black px-4 py-2 rounded shadow-lg font-bold transition-colors"
      >
        Prikaz: {view2D ? "2D (Top-Down)" : "3D (Perspective)"}
      </button>

      <Canvas shadows>
        {view2D ? (
          <OrthographicCamera
            makeDefault
            position={[0, 10, 0]}
            zoom={60}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        ) : (
          <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} />
        )}

        <ambientLight intensity={0.7} />
        <pointLight position={[10, 10, 10]} intensity={1.5} castShadow />

        <Grid infiniteGrid sectionSize={1} fadeDistance={25} cellColor="#444" />
        <Environment preset="city" />

        {modelsData.map((model) => (
          <CabinetModel
            key={model.id}
            id={model.id}
            url={model.url}
            position={model.position}
            rotation={model.rotation}
          />
        ))}

        <OrbitControls enableRotate={!view2D} makeDefault />
      </Canvas>
    </div>
  );
}
