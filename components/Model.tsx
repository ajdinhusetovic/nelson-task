"use client";
import { useRef, useLayoutEffect, useState, useCallback } from "react";
import { useGLTF, PivotControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { GLTF } from "three-stdlib";
import { toast } from "sonner";

type GLTFResult = GLTF & {
  nodes: { [key: string]: THREE.Object3D };
  materials: { [key: string]: THREE.Material };
};

interface CabinetModelProps {
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
  id: string;
}

export function CabinetModel({
  url,
  position,
  rotation,
  id,
}: CabinetModelProps) {
  const { scene } = useGLTF(url) as GLTFResult;
  const { scene: globalScene } = useThree();

  const meshRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);

  const [safeTransform, setSafeTransform] = useState({ position, rotation });

  useLayoutEffect(() => {
    if (meshRef.current && groupRef.current) {
      const box = new THREE.Box3().setFromObject(meshRef.current);
      meshRef.current.position.y = -box.min.y;

      groupRef.current.userData.isCabinet = true;
      groupRef.current.userData.cabinetId = id;
    }
  }, [scene, id]);

  const checkCollisions = useCallback((): boolean => {
    if (!groupRef.current || !meshRef.current) return false;

    groupRef.current.updateMatrixWorld(true);
    const thisBox = new THREE.Box3().setFromObject(groupRef.current);

    let colliding = false;

    globalScene.traverse((object) => {
      if (colliding) return;

      if (
        object instanceof THREE.Group &&
        object.userData.isCabinet === true &&
        object.userData.cabinetId !== id
      ) {
        object.updateMatrixWorld(true);
        const otherBox = new THREE.Box3().setFromObject(object);

        const epsilon = 0.05;
        const shrunkOther = otherBox.clone().expandByScalar(-epsilon);

        if (thisBox.intersectsBox(shrunkOther)) {
          colliding = true;
        }
      }
    });

    return colliding;
  }, [globalScene, id]);

  const revertToSafeTransform = useCallback(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(...safeTransform.position);
    groupRef.current.rotation.set(...safeTransform.rotation);
    groupRef.current.updateMatrixWorld(true);
  }, [safeTransform]);

  const handleUpdate = async () => {
    if (!groupRef.current) return;

    if (checkCollisions()) {
      toast.error("Models cannot overlap", {
        id: `collision-${id}`,
        duration: 2000,
      });
      revertToSafeTransform();
      return;
    }

    const currentPos = new THREE.Vector3();
    groupRef.current.getWorldPosition(currentPos);

    const worldQuat = new THREE.Quaternion();
    groupRef.current.getWorldQuaternion(worldQuat);
    const worldRot = new THREE.Euler().setFromQuaternion(worldQuat);

    const newPos: [number, number, number] = [
      currentPos.x,
      currentPos.y,
      currentPos.z,
    ];
    const newRot: [number, number, number] = [
      worldRot.x,
      worldRot.y,
      worldRot.z,
    ];

    try {
      const docRef = doc(db, "models", id);
      await updateDoc(docRef, { position: newPos, rotation: newRot });

      setSafeTransform({ position: newPos, rotation: newRot });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <PivotControls
      key={id}
      scale={0.7}
      anchor={[0, 0, 0]}
      depthTest={false}
      activeAxes={[true, true, true]}
      disableScaling={true}
      onDragEnd={handleUpdate}
    >
      <group
        ref={groupRef}
        position={position}
        rotation={rotation}
        userData={{ isCabinet: true, cabinetId: id }}
      >
        <primitive ref={meshRef} object={scene.clone()} scale={1.5} />
      </group>
    </PivotControls>
  );
}
