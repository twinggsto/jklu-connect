import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

from slides_data import SLIDES

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(BASE_DIR, 'docs', 'presentation', 'JKLU_Connect_Presentation_Source')
SCREENSHOTS_DIR = os.path.join(ASSETS_DIR, 'screenshots')
DIAGRAMS_DIR = os.path.join(ASSETS_DIR, 'diagrams')
OUTPUT_PPTX = os.path.join(BASE_DIR, 'docs', 'presentation', 'JKLU_Connect_Complete_Product_Demo.pptx')

# Brand Color Palette
C_NAVY_DARK = RGBColor(11, 19, 43)        # #0B132B deep background
C_NAVY_CARD = RGBColor(20, 32, 58)        # #14203A dark card
C_NAVY_SURFACE = RGBColor(28, 44, 76)     # #1C2C4C dark border / highlight
C_SLATE_BG = RGBColor(248, 250, 252)      # #F8FAFC light background
C_CARD_BG = RGBColor(255, 255, 255)       # Pure white
C_BORDER = RGBColor(226, 232, 240)        # #E2E8F0 subtle border
C_TEXT_DARK = RGBColor(15, 23, 42)        # #0F172A primary dark text
C_TEXT_MUTED = RGBColor(100, 116, 139)    # #64748B secondary text
C_TEXT_LIGHT = RGBColor(255, 255, 255)    # White
C_TEXT_LIGHT_MUTED = RGBColor(148, 163, 184) # Light muted
C_BLUE_PRIMARY = RGBColor(30, 58, 138)    # #1E3A8A institutional blue
C_CYAN_ACCENT = RGBColor(2, 132, 199)     # #0284C7 bright cyan / action
C_AMBER_ACCENT = RGBColor(217, 119, 6)    # #D97706 warm gold / alert
C_EMERALD_ACCENT = RGBColor(16, 185, 129) # #10B981 verified / success
C_ROSE_ACCENT = RGBColor(225, 29, 72)     # #E11D48 warning / error

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

def resolve_image(filename):
    if not filename:
        return None
    p1 = os.path.join(SCREENSHOTS_DIR, filename)
    if os.path.exists(p1):
        return p1
    p2 = os.path.join(DIAGRAMS_DIR, filename)
    if os.path.exists(p2):
        return p2
    return None

def add_header(slide, section_name, title, subtitle, is_dark=False):
    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.08))
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = C_CYAN_ACCENT if not is_dark else C_AMBER_ACCENT
    top_bar.line.fill.background()

    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.30), Inches(3.4), Inches(0.32))
    pill.fill.solid()
    pill.fill.fore_color.rgb = C_BLUE_PRIMARY if not is_dark else C_NAVY_SURFACE
    pill.line.fill.background()
    tf_p = pill.text_frame
    tf_p.word_wrap = True
    p_p = tf_p.paragraphs[0]
    p_p.text = section_name.upper()
    p_p.font.size = Pt(9.0)
    p_p.font.bold = True
    p_p.font.color.rgb = RGBColor(255, 255, 255)
    p_p.alignment = PP_ALIGN.CENTER

    txBox = slide.shapes.add_textbox(Inches(0.8), Inches(0.66), Inches(11.733), Inches(0.92))
    tf = txBox.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0

    p_title = tf.paragraphs[0]
    p_title.text = title
    p_title.font.size = Pt(18.5)
    p_title.font.bold = True
    p_title.font.color.rgb = C_TEXT_LIGHT if is_dark else C_TEXT_DARK

    p_sub = tf.add_paragraph()
    p_sub.text = subtitle
    p_sub.font.size = Pt(10.5)
    p_sub.font.color.rgb = C_TEXT_LIGHT_MUTED if is_dark else C_TEXT_MUTED
    p_sub.space_before = Pt(2.5)

def add_footer(slide, current_num, total_num=76, is_dark=False):
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(7.05), Inches(11.733), Inches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = C_NAVY_SURFACE if is_dark else C_BORDER
    line.line.fill.background()

    txBox = slide.shapes.add_textbox(Inches(0.8), Inches(7.1), Inches(8.0), Inches(0.3))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = "JKLU CONNECT — Comprehensive Institutional Alumni & Mentorship Platform | Production: https://jklu-connect.pages.dev"
    p.font.size = Pt(8.5)
    p.font.color.rgb = C_TEXT_LIGHT_MUTED if is_dark else C_TEXT_MUTED

    txNum = slide.shapes.add_textbox(Inches(10.533), Inches(7.1), Inches(2.0), Inches(0.3))
    tf_num = txNum.text_frame
    p_num = tf_num.paragraphs[0]
    p_num.text = f"Slide {current_num} of {total_num}"
    p_num.font.size = Pt(8.5)
    p_num.font.bold = True
    p_num.alignment = PP_ALIGN.RIGHT
    p_num.font.color.rgb = C_CYAN_ACCENT if is_dark else C_BLUE_PRIMARY

def render_feature_slide(slide_idx, sec, title, sub, screenshot, bullets, tech, notes):
    slide = prs.slides.add_slide(blank_layout)
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = C_SLATE_BG
    bg.line.fill.background()

    add_header(slide, sec, title, sub, is_dark=False)
    add_footer(slide, slide_idx, 76, is_dark=False)

    img_left = Inches(0.8)
    img_top = Inches(1.70)
    img_width = Inches(7.3)
    img_height = Inches(4.95)

    card_bg = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, img_left - Inches(0.06), img_top - Inches(0.06), img_width + Inches(0.12), img_height + Inches(0.12))
    card_bg.fill.solid()
    card_bg.fill.fore_color.rgb = C_CARD_BG
    card_bg.line.color.rgb = C_BORDER
    card_bg.line.width = Pt(1)

    img_path = resolve_image(screenshot)
    if img_path:
        try:
            slide.shapes.add_picture(img_path, img_left, img_top, width=img_width, height=img_height)
        except Exception as e:
            print(f"Error loading {img_path}: {e}")
    else:
        ph = slide.shapes.add_textbox(img_left, img_top + Inches(2.0), img_width, Inches(1.0))
        p = ph.text_frame.paragraphs[0]
        p.text = f"[Captured Screen: {screenshot}]"
        p.alignment = PP_ALIGN.CENTER
        p.font.color.rgb = C_TEXT_MUTED

    panel_left = Inches(8.35)
    panel_top = Inches(1.64)
    panel_width = Inches(4.183)

    f_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, panel_left, panel_top, panel_width, Inches(3.28))
    f_card.fill.solid()
    f_card.fill.fore_color.rgb = C_CARD_BG
    f_card.line.color.rgb = C_BORDER
    f_card.line.width = Pt(1)

    tx_f = slide.shapes.add_textbox(panel_left + Inches(0.2), panel_top + Inches(0.14), panel_width - Inches(0.4), Inches(2.98))
    tf_f = tx_f.text_frame
    tf_f.word_wrap = True
    tf_f.margin_left = tf_f.margin_top = tf_f.margin_right = tf_f.margin_bottom = 0

    p_f_hdr = tf_f.paragraphs[0]
    p_f_hdr.text = "Feature Implementation & Capabilities"
    p_f_hdr.font.size = Pt(11.5)
    p_f_hdr.font.bold = True
    p_f_hdr.font.color.rgb = C_BLUE_PRIMARY

    for b in bullets:
        p_b = tf_f.add_paragraph()
        p_b.text = f"• {b}"
        p_b.font.size = Pt(9.5)
        p_b.font.color.rgb = C_TEXT_DARK
        p_b.space_before = Pt(3.8)

    t_top = panel_top + Inches(3.42)
    t_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, panel_left, t_top, panel_width, Inches(1.70))
    t_card.fill.solid()
    t_card.fill.fore_color.rgb = RGBColor(241, 245, 249)
    t_card.line.color.rgb = RGBColor(203, 213, 225)
    t_card.line.width = Pt(1)

    tx_t = slide.shapes.add_textbox(panel_left + Inches(0.2), t_top + Inches(0.12), panel_width - Inches(0.4), Inches(1.46))
    tf_t = tx_t.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0

    p_t_hdr = tf_t.paragraphs[0]
    p_t_hdr.text = "Database & Architecture Specifications"
    p_t_hdr.font.size = Pt(10.5)
    p_t_hdr.font.bold = True
    p_t_hdr.font.color.rgb = C_CYAN_ACCENT

    for item in tech:
        p_item = tf_t.add_paragraph()
        p_item.text = f"▪ {item}"
        p_item.font.size = Pt(9.0)
        p_item.font.color.rgb = C_TEXT_DARK
        p_item.space_before = Pt(2.5)

    slide.notes_slide.notes_text_frame.text = notes
    return slide

def render_hero_slide(slide_idx, sec, title, sub, bullets, metrics, notes, screenshot=None):
    slide = prs.slides.add_slide(blank_layout)
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = C_NAVY_DARK
    bg.line.fill.background()

    add_header(slide, sec, title, sub, is_dark=True)
    add_footer(slide, slide_idx, 76, is_dark=True)

    img_path = resolve_image(screenshot)
    if img_path:
        img_left = Inches(6.9)
        img_top = Inches(1.72)
        img_width = Inches(5.633)
        img_height = Inches(4.88)
        card_bg = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, img_left - Inches(0.06), img_top - Inches(0.06), img_width + Inches(0.12), img_height + Inches(0.12))
        card_bg.fill.solid()
        card_bg.fill.fore_color.rgb = C_NAVY_CARD
        card_bg.line.color.rgb = C_NAVY_SURFACE
        slide.shapes.add_picture(img_path, img_left, img_top, width=img_width, height=img_height)
        content_width = Inches(5.7)
    else:
        content_width = Inches(11.733)

    txBox = slide.shapes.add_textbox(Inches(0.8), Inches(1.72), content_width, Inches(3.2))
    tf = txBox.text_frame
    tf.word_wrap = True
    p0 = tf.paragraphs[0]
    p0.text = "Institutional Context & Core Impact"
    p0.font.size = Pt(13.5)
    p0.font.bold = True
    p0.font.color.rgb = C_AMBER_ACCENT

    for b in bullets:
        p = tf.add_paragraph()
        p.text = f"• {b}"
        p.font.size = Pt(10.5)
        p.font.color.rgb = C_TEXT_LIGHT
        p.space_before = Pt(5)

    m_top = Inches(5.25)
    col_width = (content_width - Inches(0.4)) / len(metrics)
    for i, (m_val, m_lbl) in enumerate(metrics):
        m_left = Inches(0.8) + i * (col_width + Inches(0.2))
        m_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m_left, m_top, col_width, Inches(1.4))
        m_card.fill.solid()
        m_card.fill.fore_color.rgb = C_NAVY_CARD
        m_card.line.color.rgb = C_NAVY_SURFACE
        m_card.line.width = Pt(1)

        tx_m = slide.shapes.add_textbox(m_left + Inches(0.1), m_top + Inches(0.15), col_width - Inches(0.2), Inches(1.1))
        tf_m = tx_m.text_frame
        tf_m.word_wrap = True
        p_val = tf_m.paragraphs[0]
        p_val.text = str(m_val)
        p_val.font.size = Pt(18)
        p_val.font.bold = True
        p_val.font.color.rgb = C_CYAN_ACCENT
        p_val.alignment = PP_ALIGN.CENTER

        p_lbl = tf_m.add_paragraph()
        p_lbl.text = m_lbl
        p_lbl.font.size = Pt(9.0)
        p_lbl.font.color.rgb = C_TEXT_LIGHT_MUTED
        p_lbl.alignment = PP_ALIGN.CENTER
        p_lbl.space_before = Pt(3)

    slide.notes_slide.notes_text_frame.text = notes
    return slide

def render_erd_slide(slide_idx, title, sub, erd_img, notes):
    slide = prs.slides.add_slide(blank_layout)
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = C_SLATE_BG
    bg.line.fill.background()

    add_header(slide, "SECTION 7: TECHNICAL ARCHITECTURE", title, sub, is_dark=False)
    add_footer(slide, slide_idx, 76, is_dark=False)

    img_left = Inches(0.8)
    img_top = Inches(1.68)
    img_width = Inches(8.5)
    img_height = Inches(5.12)

    card_bg = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, img_left - Inches(0.06), img_top - Inches(0.06), img_width + Inches(0.12), img_height + Inches(0.12))
    card_bg.fill.solid()
    card_bg.fill.fore_color.rgb = C_CARD_BG
    card_bg.line.color.rgb = C_BORDER

    img_path = resolve_image(erd_img)
    if img_path:
        slide.shapes.add_picture(img_path, img_left, img_top, width=img_width, height=img_height)

    panel_left = Inches(9.5)
    panel_top = Inches(1.62)
    panel_width = Inches(3.033)

    l_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, panel_left, panel_top, panel_width, Inches(5.24))
    l_card.fill.solid()
    l_card.fill.fore_color.rgb = C_CARD_BG
    l_card.line.color.rgb = C_BORDER

    tx = slide.shapes.add_textbox(panel_left + Inches(0.2), panel_top + Inches(0.2), panel_width - Inches(0.4), Inches(4.8))
    tf = tx.text_frame
    tf.word_wrap = True

    p0 = tf.paragraphs[0]
    p0.text = "Traditional Chen Standards"
    p0.font.size = Pt(11.5)
    p0.font.bold = True
    p0.font.color.rgb = C_BLUE_PRIMARY

    symbols = [
        ("Rectangles", "17 Strong Relational Entities"),
        ("Double Rectangles", "Weak Entities dependent on parents"),
        ("Diamonds", "Active Relationships & Associations"),
        ("Ellipses", "Single-Valued Scalar Attributes"),
        ("Double Ellipses", "Multivalued Attributes (e.g. skills)"),
        ("Underlined Text", "Primary Key & Composite Identifiers"),
        ("Cardinality (1:1, 1:N, M:N)", "Explicit Foreign Key Multiplicities"),
        ("Total Participation", "Double Lines for Mandatory Links"),
    ]

    for sym, desc in symbols:
        p = tf.add_paragraph()
        p.text = f"▪ {sym}: {desc}"
        p.font.size = Pt(9.0)
        p.font.color.rgb = C_TEXT_DARK
        p.space_before = Pt(4)

    slide.notes_slide.notes_text_frame.text = notes
    return slide

def main():
    print(f"=== JKLU CONNECT — GENERATING 76-SLIDE PRESENTATION DECK ===")
    print(f"Total slides defined: {len(SLIDES)}")

    for i, s in enumerate(SLIDES):
        s_num = s["num"]
        s_type = s["type"]
        sec = s["section"]
        title = s["title"]
        sub = s["subtitle"]
        notes = s["notes"]

        if s_type == "hero":
            bullets = s["bullets"]
            metrics = s["tech"]
            screenshot = s.get("screenshot")
            render_hero_slide(s_num, sec, title, sub, bullets, metrics, notes, screenshot)
        elif s_type == "feature":
            bullets = s["bullets"]
            tech = s["tech"]
            screenshot = s["screenshot"]
            render_feature_slide(s_num, sec, title, sub, screenshot, bullets, tech, notes)
        elif s_type == "erd":
            screenshot = s["screenshot"]
            render_erd_slide(s_num, title, sub, screenshot, notes)
        
        if s_num % 10 == 0 or s_num == len(SLIDES):
            print(f"  Processed {s_num}/{len(SLIDES)} slides...")

    prs.save(OUTPUT_PPTX)
    size_mb = os.path.getsize(OUTPUT_PPTX) / (1024 * 1024)
    print(f"\n[Success] Presentation saved successfully!")
    print(f"  File: {OUTPUT_PPTX}")
    print(f"  Size: {size_mb:.2f} MB")
    print(f"  Total Slides: {len(prs.slides)}")

if __name__ == "__main__":
    main()
