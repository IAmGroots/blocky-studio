/* ==========================================================================
   Blocky Character Studio 3D v1.0 — Blender Setup Script Generator (.py)
   Generates a self-contained Blender 3.6–4.3+ Python script that converts
   exported .GLB joint hierarchy into a zero-weight-paint Armature + clean
   Socket_* Empty controls + 4×4 Face Atlas Shader switcher!
   ========================================================================== */
(function (global) {
  'use strict';

  const BS = (global.BlockyStudio = global.BlockyStudio || {});

  function generateBlenderSetupScript(cfg) {
    const charName = (cfg && cfg.name ? cfg.name : 'Karakter Blocky').replace(/["'\\]/g, '');
    const rigMode = (cfg && cfg.rigMode ? cfg.rigMode : 'r15').toUpperCase();
    const cells = BS.FACE_ATLAS_CELLS || [];
    const legendLines = cells
      .map((c, idx) => `#   ${String(idx).padStart(2, ' ')} = ${c.label} (${c.id})`)
      .join('\n');

    return `"""
Blocky Character Studio 3D v${BS.VERSION || '1.0'} — Blender Auto-Rig & Face Atlas Setup Script
Karakter : ${charName}
Rig Mode : ${rigMode}
Kompatibel: Blender 3.6, 4.0, 4.1, 4.2, 4.3+

CARA PAKAI DI BLENDER:
1. File -> Import -> glTF 2.0 (.glb/.gltf) dan pilih file .GLB dari Blocky Studio.
   (Disarankan ekspor dengan Pose "A-Pose Netral" atau "T-Pose Netral" + Skala "Blender 1.60m".)
2. Buka workspace "Scripting" -> Open file script ini -> klik "Run Script" (Alt+P).
3. Script otomatis:
   - Merapikan semua Empty "Socket_*" (tampilan ARROWS siap tempel prop Blender).
   - Membangun Armature "Blocky_Armature" (rigid bone parenting, 0 weight painting!).
   - Menambahkan properti "face_index" (0..15) pada Armature untuk ganti ekspresi
     jika kamu menempelkan tekstur Face Atlas 4x4 (.PNG) pada material "Mat_Face".

PETA INDEX FACE ATLAS 4x4 (properti "face_index"):
${legendLines}
"""

import os
import bpy
from mathutils import Vector

# ---- Opsi Cepat ----
BUILD_ARMATURE = True           # Buat Armature Pose-Mode (disarankan untuk A-Pose / T-Pose)
FORCE_ARMATURE_OVER_BAKED = False  # Set True jika ingin ganti animasi bake .GLB jadi Armature
SOCKET_DISPLAY_SIZE = 0.12      # Ukuran tampilan sumbu Empty Socket_* di viewport (meter)
FACE_ATLAS_PNG_PATH = ""        # Opsional: isi path penuh ke file *-face-atlas-4x4.png


def find_node(name):
    """Cari object berdasarkan nama eksak atau prefix glTF (.001)."""
    obj = bpy.data.objects.get(name)
    if obj:
        return obj
    for o in bpy.data.objects:
        if o.name == name or o.name.startswith(name + "."):
            return o
    return None


def world_pos(obj, fallback=None):
    if obj is None:
        return Vector(fallback or (0.0, 0.0, 0.0))
    return obj.matrix_world.translation.copy()


def has_baked_joint_actions(joint_objs):
    for obj in joint_objs:
        if obj and obj.animation_data and obj.animation_data.action:
            return True
    return False


def style_sockets():
    styled = []
    for obj in bpy.data.objects:
        if obj.name.startswith("Socket_"):
            obj.empty_display_type = "ARROWS"
            obj.empty_display_size = SOCKET_DISPLAY_SIZE
            obj.show_name = True
            styled.append(obj.name)
    return styled


def parent_keep_world(child, armature_obj, bone_name):
    world_mat = child.matrix_world.copy()
    child.parent = armature_obj
    child.parent_type = "BONE"
    child.parent_bone = bone_name
    child.matrix_parent_inverse.identity()
    bpy.context.view_layer.update()
    child.matrix_world = world_mat


def build_rigid_armature():
    rig_root = find_node("Rig_Root") or find_node("Body_Bounce")
    if not rig_root:
        print("[Blocky Studio] Rig_Root tidak ditemukan. Pastikan sudah Import .GLB terlebih dahulu.")
        return None

    joint_names = [
        "Body_Bounce", "Torso_Pivot", "Head_Pivot", "Head",
        "Arm_L", "Elbow_L", "Hand_L", "Arm_R", "Elbow_R", "Hand_R",
        "Leg_L", "Knee_L", "Foot_L", "Leg_R", "Knee_R", "Foot_R"
    ]
    nodes = {n: find_node(n) for n in joint_names}
    if has_baked_joint_actions(nodes.values()) and not FORCE_ARMATURE_OVER_BAKED:
        print("[Blocky Studio] Terdeteksi animasi bake glTF aktif! Armature dilewati agar keyframe tetap utuh.")
        print("                (Set FORCE_ARMATURE_OVER_BAKED = True jika tetap ingin bangun Armature.)")
        return None

    # Hapus armature lama jika script dijalankan ulang
    old_arm = bpy.data.objects.get("Blocky_Armature")
    if old_arm:
        bpy.data.objects.remove(old_arm, do_unlink=True)

    bpy.context.view_layer.update()
    root_origin = world_pos(rig_root)

    arm_data = bpy.data.armatures.new("Blocky_ArmatureData")
    arm_data.display_type = "STICK"
    arm_obj = bpy.data.objects.new("Blocky_Armature", arm_data)
    arm_obj.location = root_origin
    arm_obj.show_in_front = True
    bpy.context.collection.objects.link(arm_obj)

    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    inv_arm = arm_obj.matrix_world.inverted()

    def loc(obj, fallback=(0.0, 0.0, 0.0)):
        return inv_arm @ world_pos(obj, fallback)

    def add_bone(name, head_pt, tail_pt, parent_bone=None):
        b = eb.new(name)
        b.head = head_pt
        if (tail_pt - head_pt).length < 0.02:
            tail_pt = head_pt + Vector((0.0, 0.0, 0.15))
        b.tail = tail_pt
        if parent_bone:
            b.parent = parent_bone
            b.use_connect = False
        return b

    p_pelvis = loc(nodes["Torso_Pivot"] or nodes["Body_Bounce"], (0, 0, 0.68))
    p_neck = loc(nodes["Head_Pivot"], p_pelvis + Vector((0, 0, 0.50)))
    p_head_top = loc(find_node("Socket_HeadTop"), p_neck + Vector((0, 0, 0.42)))

    b_root = add_bone("Root", Vector((0, 0, 0)), Vector((0, 0, max(0.25, p_pelvis.z * 0.45))))
    b_torso = add_bone("Torso", p_pelvis, p_neck, b_root)
    b_head = add_bone("Head", p_neck, p_head_top, b_torso)

    # Arms (Left & Right)
    for suf, sock_name in [("L", "Socket_LeftHand"), ("R", "Socket_RightHand")]:
        p_arm = loc(nodes[f"Arm_{suf}"])
        p_elb = loc(nodes[f"Elbow_{suf}"])
        p_hand = loc(find_node(sock_name) or nodes[f"Hand_{suf}"])
        if (p_elb - p_arm).length < 0.02:
            p_elb = p_arm + Vector((0, 0, -0.22))
        if (p_hand - p_elb).length < 0.02:
            p_hand = p_elb + Vector((0, 0, -0.25))
        b_ua = add_bone(f"UpperArm.{suf}", p_arm, p_elb, b_torso)
        add_bone(f"Forearm.{suf}", p_elb, p_hand, b_ua)

    # Legs (Left & Right)
    for suf in ["L", "R"]:
        p_leg = loc(nodes[f"Leg_{suf}"])
        p_knee = loc(nodes[f"Knee_{suf}"])
        p_foot = loc(nodes[f"Foot_{suf}"])
        if (p_knee - p_leg).length < 0.02:
            p_knee = p_leg + Vector((0, 0, -0.28))
        if (p_foot - p_knee).length < 0.02:
            p_foot = p_knee + Vector((0, 0, -0.32))
        b_th = add_bone(f"Thigh.{suf}", p_leg, p_knee, b_root)
        add_bone(f"Shin.{suf}", p_knee, p_foot, b_th)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Rigid bone-parenting untuk setiap joint group (tanpa deformasi/weight-paint!)
    node_to_bone = {
        "Pelvis": "Root",
        "Skirt_Group": "Root",
        "Sarung_Group": "Root",
        "Torso": "Torso",
        "Head": "Head",
        "Arm_L": "UpperArm.L",
        "Elbow_L": "Forearm.L",
        "Arm_R": "UpperArm.R",
        "Elbow_R": "Forearm.R",
        "Leg_L": "Thigh.L",
        "Knee_L": "Shin.L",
        "Leg_R": "Thigh.R",
        "Knee_R": "Shin.R",
    }

    for node_name, bone_name in node_to_bone.items():
        obj = find_node(node_name)
        if obj and bone_name in arm_obj.data.bones:
            parent_keep_world(obj, arm_obj, bone_name)

    # Properti custom face_index (0..15) untuk animasi ganti ekspresi 4x4 atlas
    arm_obj["face_index"] = 0
    id_props = arm_obj.id_properties_ui("face_index")
    id_props.update(min=0, max=15, soft_min=0, soft_max=15, description="Index ekspresi Face Atlas 4x4 (0..15)")

    print("[Blocky Studio] Armature 'Blocky_Armature' berhasil dibuat! Masuk ke Pose Mode untuk mulai animasi.")
    return arm_obj


def setup_face_atlas_shader(controller_obj, atlas_path=""):
    """Pasang UV switcher 4x4 di material Mat_Face yang dikendalikan oleh properti face_index (0..15)."""
    mat = bpy.data.materials.get("Mat_Face") or next((m for m in bpy.data.materials if m.name.startswith("Mat_Face.")), None)
    if not mat or not mat.use_nodes:
        print("[Blocky Studio] Material 'Mat_Face' tidak ditemukan.")
        return

    if not atlas_path:
        print("[Blocky Studio] Info: Isi FACE_ATLAS_PNG_PATH jika ingin pasang Face Atlas 4x4 otomatis ke Mat_Face.")
        return
    if not os.path.exists(atlas_path):
        print(f"[Blocky Studio] File Face Atlas tidak ditemukan di: {atlas_path}")
        return

    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links

    img_node = next((n for n in nodes if n.type == "TEX_IMAGE"), None)
    if not img_node:
        print("[Blocky Studio] Node Image Texture pada Mat_Face tidak ditemukan.")
        return

    img = bpy.data.images.load(atlas_path, check_existing=True)
    img_node.image = img

    tex_coord = nodes.get("Blocky_TexCoord") or nodes.new("ShaderNodeTexCoord")
    tex_coord.name = "Blocky_TexCoord"
    tex_coord.location = (img_node.location.x - 520, img_node.location.y)

    mapping = nodes.get("Blocky_FaceAtlasMap") or nodes.new("ShaderNodeMapping")
    mapping.name = "Blocky_FaceAtlasMap"
    mapping.vector_type = "POINT"
    mapping.location = (img_node.location.x - 300, img_node.location.y)
    mapping.inputs["Scale"].default_value = (0.25, 0.25, 1.0)

    links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], img_node.inputs["Vector"])

    if controller_obj is not None:
        # Driver U = (floor(idx) % 4) * 0.25 ; Driver V = 0.75 - floor(floor(idx) / 4) * 0.25
        for axis, expr in [(0, "(int(idx) % 4) * 0.25"), (1, "0.75 - int(int(idx) / 4) * 0.25")]:
            mapping.inputs["Location"].driver_remove("default_value", axis)
            drv = mapping.inputs["Location"].driver_add("default_value", axis).driver
            drv.type = "SCRIPTED"
            var = drv.variables.new()
            var.name = "idx"
            var.type = "SINGLE_PROP"
            var.targets[0].id = controller_obj
            var.targets[0].data_path = '["face_index"]'
            drv.expression = expr
        print(f'[Blocky Studio] Face Atlas 4x4 terhubung ke {controller_obj.name}["face_index"] (0..15)!')


def main():
    styled = style_sockets()
    print(f"[Blocky Studio] {len(styled)} Socket Empty dirapikan: {', '.join(styled)}")
    ctrl = build_rigid_armature() if BUILD_ARMATURE else (find_node("Rig_Root") or find_node("Body_Bounce"))
    if ctrl and "face_index" not in ctrl:
        ctrl["face_index"] = 0
    setup_face_atlas_shader(ctrl, FACE_ATLAS_PNG_PATH)


if __name__ == "__main__":
    main()
`;
  }

  BS.generateBlenderSetupScript = generateBlenderSetupScript;
})(window);
