import math
import os
import bpy  # type: ignore[import-not-found]
from mathutils import Vector  # type: ignore[import-not-found]

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
VIDEO_DIR = os.path.dirname(BASE_DIR)
SCREENS_DIR = os.path.join(VIDEO_DIR, "screens")
RENDERS_DIR = os.path.join(BASE_DIR, "renders")
FRAMES_DIR = os.path.join(RENDERS_DIR, "frames")
os.makedirs(FRAMES_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_render_engine(scene):
    for engine in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES"):
        try:
            scene.render.engine = engine
            print(f"Using render engine: {engine}")
            break
        except TypeError:
            continue

    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 120  # 4.0s at 30fps
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")

    if hasattr(scene, "eevee"):
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = 16


def setup_world(scene):
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        # Linear approximation of #0d1321
        bg.inputs[0].default_value = (0.0045, 0.007, 0.016, 1.0)
        bg.inputs[1].default_value = 1.0


def make_bezel_material():
    mat = bpy.data.materials.new("BrushedTitanium")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.03, 0.04, 0.065, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.88
    bsdf.inputs["Roughness"].default_value = 0.28
    return mat


def make_floor_material():
    mat = bpy.data.materials.new("StudioFloor")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.006, 0.01, 0.02, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.45
    bsdf.inputs["Roughness"].default_value = 0.22
    return mat


def make_screen_material(name, image_path):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = bpy.data.images.load(image_path)
    tex_node.extension = "CLIP"

    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.9
    elif "Emission" in bsdf.inputs:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission"])
        bsdf.inputs["Emission Strength"].default_value = 0.9

    bsdf.inputs["Roughness"].default_value = 0.14
    return mat


def create_display_panel(name, image_path, location, rotation_deg, scale=1.0, bezel_mat=None):
    width = 3.2 * scale
    height = 1.8 * scale
    depth = 0.07 * scale

    # Outer bezel at origin first, apply scale so children don't inherit non-uniform scale
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    bezel = bpy.context.active_object
    bezel.name = f"{name}_Bezel"
    bezel.scale = (width + 0.14 * scale, depth, height + 0.14 * scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bezel_mat:
        bezel.data.materials.append(bezel_mat)

    # Bevel modifier for sleek rounded edges
    bev = bezel.modifiers.new(name="Bevel", type="BEVEL")
    bev.width = 0.02 * scale
    bev.segments = 3

    # Screen plane slightly in front of bezel (-Y faces the camera)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, -(depth * 0.5 + 0.008), 0.0))
    screen = bpy.context.active_object
    screen.name = f"{name}_Screen"
    screen.scale = (width, height, 1.0)
    screen.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    screen.parent = bezel
    screen.data.materials.append(make_screen_material(f"{name}_Mat", image_path))

    # Position and rotate the assembled panel
    bezel.location = location
    bezel.rotation_euler = tuple(math.radians(a) for a in rotation_deg)
    return bezel


def add_studio_lights():
    # Warm amber key light (#fca311)
    bpy.ops.object.light_add(type="AREA", location=(4.5, -5.0, 4.2))
    key = bpy.context.active_object
    key.name = "KeyLight_Amber"
    key.data.energy = 360
    key.data.size = 4.0
    key.data.color = (1.0, 0.68, 0.18)
    key.rotation_euler = (math.radians(58), 0, math.radians(38))

    # Cool cyan rim light (#38bdf8)
    bpy.ops.object.light_add(type="AREA", location=(-4.8, -3.5, 3.6))
    rim = bpy.context.active_object
    rim.name = "RimLight_Cyan"
    rim.data.energy = 280
    rim.data.size = 4.5
    rim.data.color = (0.22, 0.74, 0.98)
    rim.rotation_euler = (math.radians(62), 0, math.radians(-45))

    # Soft front fill
    bpy.ops.object.light_add(type="AREA", location=(0.0, -7.0, 2.8))
    fill = bpy.context.active_object
    fill.name = "FillLight_Soft"
    fill.data.energy = 140
    fill.data.size = 6.0
    fill.data.color = (0.85, 0.9, 1.0)
    fill.rotation_euler = (math.radians(78), 0, 0)


def setup_camera_and_animation(scene):
    # Target empty at center hero screen
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0.0, 0.0, 1.25))
    target = bpy.context.active_object
    target.name = "CameraTarget"

    bpy.ops.object.camera_add(location=(-2.8, -6.8, 1.85))
    cam = bpy.context.active_object
    cam.name = "MainCamera"
    cam.data.lens = 42
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = target
    cam.data.dof.aperture_fstop = 4.5

    track = cam.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    scene.camera = cam

    # Animate camera sweeping smoothly from left-wide to hero-front
    cam.location = Vector((-2.6, -6.9, 1.95))
    cam.keyframe_insert(data_path="location", frame=1)

    cam.location = Vector((0.35, -5.1, 1.42))
    cam.keyframe_insert(data_path="location", frame=72)

    cam.location = Vector((1.15, -4.65, 1.32))
    cam.keyframe_insert(data_path="location", frame=120)

    if cam.animation_data and cam.animation_data.action:
        for fcurve in getattr(cam.animation_data.action, "fcurves", []):
            for kf in fcurve.keyframe_points:
                kf.interpolation = "BEZIER"
                kf.handle_left_type = "AUTO_CLAMPED"
                kf.handle_right_type = "AUTO_CLAMPED"


def main():
    clear_scene()
    scene = bpy.context.scene
    set_render_engine(scene)
    setup_world(scene)

    # Reflective floor
    bpy.ops.mesh.primitive_plane_add(size=36.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.name = "StudioFloor"
    floor.data.materials.append(make_floor_material())

    bezel_mat = make_bezel_material()

    # Hero center panel: Home recipes
    hero = create_display_panel(
        "Panel_Home",
        os.path.join(SCREENS_DIR, "02-home-recipes.png"),
        location=(0.0, 0.0, 1.28),
        rotation_deg=(0.0, 0.0, 0.0),
        scale=1.05,
        bezel_mat=bezel_mat,
    )
    # Subtle float animation on hero panel
    hero.location = (0.0, 0.0, 1.24)
    hero.keyframe_insert(data_path="location", frame=1)
    hero.location = (0.0, 0.0, 1.32)
    hero.keyframe_insert(data_path="location", frame=120)

    # Left angled panel: Landing page
    create_display_panel(
        "Panel_Landing",
        os.path.join(SCREENS_DIR, "01-landing.png"),
        location=(-3.45, 0.95, 1.22),
        rotation_deg=(0.0, 0.0, 24.0),
        scale=0.88,
        bezel_mat=bezel_mat,
    )

    # Right angled panel: Recipe Detail
    create_display_panel(
        "Panel_Detail",
        os.path.join(SCREENS_DIR, "03-recipe-detail.png"),
        location=(3.45, 0.95, 1.22),
        rotation_deg=(0.0, 0.0, -24.0),
        scale=0.88,
        bezel_mat=bezel_mat,
    )

    add_studio_lights()
    setup_camera_and_animation(scene)

    blend_path = os.path.join(BASE_DIR, "pi_food_3d.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved Blender scene: {blend_path}")

    if os.environ.get("TEST_FRAME"):
        scene.frame_set(int(os.environ["TEST_FRAME"]))
        bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)
    print("Blender render complete.")


if __name__ == "__main__":
    main()
