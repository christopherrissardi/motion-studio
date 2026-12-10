from manim import *


class StudioStarterScene(Scene):
    """Cena starter Manim (não requer LaTeX; usa Text nativo)."""

    def construct(self):
        self.camera.background_color = "#090b12"
        title = Text("MOTION STUDIO", font_size=64, weight=BOLD, color="#F8FAFC")
        subtitle = Text("Manim Procedural Animation Starter", font_size=28, color="#FB923C")
        subtitle.next_to(title, DOWN, buff=0.45)

        ring = Circle(radius=2.6, color="#F97316", stroke_width=4).set_opacity(0.35)
        self.play(Create(ring), Write(title), run_time=1.4)
        self.play(FadeIn(subtitle, shift=UP * 0.3), ring.animate.scale(1.12), run_time=1.0)
        self.wait(1.0)
        self.play(FadeOut(VGroup(title, subtitle, ring)), run_time=0.7)
