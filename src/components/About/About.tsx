import ScrollColorParagraph from "@/components/About/ScrollColorParagraph";
import MagneticResumeButton from "@/components/About/MagneticResumeButton";

const ABOUT_OPENING_EMPHASIS =
  "I'm a full-stack developer and DevOps enthusiast";
const ABOUT_CONTINUATION = [
  { text: "who enjoys " },
  { text: "building things", italic: true },
  {
    text: ", solving problems, and turning ideas into reliable applications. Beyond code, I love ",
  },
  { text: "exploring new places", italic: true },
  { text: ", photography, and experimenting with creative ideas." },
];

export default function About() {
  return (
    <section
      id="about"
      className="relative w-full overflow-visible bg-transparent"
    >
      <div
        data-about-scroll-track
        className="about-scroll-track relative mx-auto w-full max-w-[1400px] px-[clamp(20px,5vw,72px)]"
      >
        <div
          data-about-sticky
          className="about-scroll-sticky relative mx-auto w-full py-[8dvh] max-[767px]:py-8"
        >
          <div className="relative mb-4 h-[40px] w-full">
            <span
              data-scroll-reveal
              className="about-support-reveal absolute left-1 top-0 -rotate-[7.89deg] font-[family-name:var(--font-just-another-hand)] text-[29px] leading-[29px] tracking-[0.8px] text-black"
            >
              about me!
            </span>
            <img
              src="/arrows/heading-underline.svg"
              alt=""
              data-scroll-reveal
              style={{ transitionDelay: "140ms" }}
              className="about-support-reveal pointer-events-none absolute left-[26px] top-[23px] h-[15px] w-[78px]"
            />
          </div>
          <ScrollColorParagraph
            openingEmphasis={ABOUT_OPENING_EMPHASIS}
            continuation={ABOUT_CONTINUATION}
            className="m-0 text-left font-[family-name:var(--font-inter)] text-[clamp(23px,3.4vw,44px)] font-bold leading-[1.2] tracking-[-0.035em]"
          />

          <MagneticResumeButton />
        </div>
      </div>
    </section>
  );
}
