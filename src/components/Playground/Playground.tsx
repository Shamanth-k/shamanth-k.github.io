"use client";

import TextPressure from "./TextPressure";

const playgroundItems = [
  {
    title: "Music Widget",

    subtitle: "Windows Desktop Utility",

    version: "V1.0.0",

    description:
      "A lightweight floating music widget that automatically detects Windows media sessions and displays album artwork, track information, playback progress, and media controls.",

    tags: ["Electron", "React", "TypeScript", "C#", ".NET 8", "GSMTC"],

    platform: "WINDOWS • DESKTOP",
  },
];

/* ============================================================

   PLAYGROUND CARD

   ============================================================ */

function PlaygroundCard({ item }: { item: (typeof playgroundItems)[number] }) {
  return (
    <article
      className="
        experience-card
        relative
        box-border
        h-[174px]
        max-[1023px]:h-auto
        max-[1023px]:min-h-[210px]
        max-[700px]:min-h-[220px]
        w-full
        max-w-[586px]
        overflow-hidden
        rounded-none
        [clip-path:polygon(8px_0,calc(100%_-_8px)_0,100%_8px,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,8px_100%,0_calc(100%_-_8px),0_8px)]
        bg-transparent
        transition-transform
        duration-200
        hover:-translate-y-[2px]
      "
    >
      <div
        className="
          flex
          h-full
          max-[1023px]:h-auto
          max-[1023px]:min-h-[210px]
          max-[700px]:min-h-[220px]
          w-full
          flex-col
          items-start
          gap-[10px]
          px-[18px]
          pb-[14px]
          pt-[16px]
          max-[700px]:gap-3
          max-[700px]:px-3
          max-[700px]:py-3
        "
      >
        {/* HEADER */}
        <div
          className="
            flex
            h-[36px]
            max-[700px]:h-auto
            max-[700px]:min-h-[40px]
            w-full
            items-center
            justify-between
            max-[700px]:flex-wrap
            max-[700px]:items-start
            max-[700px]:gap-y-2
          "
        >
          <div
            className="
              flex
              h-[36px]
              items-center
              gap-[10px]
            "
          >
            <div
              className="
                flex
                h-[36px]
                w-[36px]
                shrink-0
                items-center
                justify-center
                rounded-full
                bg-[#111111]
              "
            >
              <span
                className="
                  h-[14px]
                  w-[14px]
                  rounded-full
                  border-[3px]
                  border-[#FAF8F3]
                  bg-[#F8DB6A]
                "
              />
            </div>

            <div
              className="
                flex
                flex-col
                items-start
                gap-[1px]
              "
            >
              <h3
                className="
                  m-0
                  font-[family-name:var(--font-poppins)]
                  text-[14px]
                  max-[700px]:text-[16px]
                  font-bold
                  leading-[17px]
                  text-[#111111]
                "
              >
                {item.title}
              </h3>

              <p
                className="
                  m-0
                  font-[family-name:var(--font-poppins)]
                  text-[10px]
                  max-[700px]:text-[12px]
                  max-[700px]:leading-[15px]
                  font-normal
                  leading-[12px]
                  text-[#555555]
                "
              >
                {item.subtitle}
              </p>
            </div>
          </div>

          <div
            className="
              flex
              h-[17px]
              items-center
              gap-[6px]
              max-[700px]:ml-[46px]
              max-[700px]:h-auto
              max-[700px]:w-full
              max-[700px]:flex-wrap
              max-[700px]:gap-x-2
              max-[700px]:gap-y-2
            "
          >
            <span
              className="
                box-border
                flex
                h-[17px]
                items-start
                rounded-[20px]
                border
                border-[#111111]
                bg-[#B5F2AB]
                px-[8px]
                py-[3px]
                font-[family-name:var(--font-poppins)]
                text-[9px]
                max-[700px]:h-[22px]
                max-[700px]:px-[10px]
                max-[700px]:py-[4px]
                max-[700px]:text-[11px]
                max-[700px]:leading-[13px]
                font-semibold
                uppercase
                leading-[11px]
                text-[#111111]
              "
            >
              {item.version}
            </span>

            <span
              className="
                box-border
                flex
                h-[17px]
                items-start
                rounded-[20px]
                border
                border-[#111111]
                bg-[#F8DB6A]
                px-[8px]
                py-[3px]
                font-[family-name:var(--font-poppins)]
                text-[9px]
                max-[700px]:h-[22px]
                max-[700px]:px-[10px]
                max-[700px]:py-[4px]
                max-[700px]:text-[11px]
                max-[700px]:leading-[13px]
                font-semibold
                uppercase
                leading-[11px]
                text-[#111111]
              "
            >
              DOWNLOADABLE
            </span>

            <span
              className="
                ml-[8px]
                whitespace-nowrap
                font-[family-name:var(--font-poppins)]
                text-[9px]
                max-[700px]:text-[11px]
                max-[700px]:leading-[14px]
                font-medium
                uppercase
                leading-[11px]
                text-[#888888]
              "
            >
              {item.platform}
            </span>
          </div>
        </div>

        {/* DIVIDER */}
        <div className="h-px w-full shrink-0 bg-[#E8E8E8]" />

        {/* DESCRIPTION */}
        <p
          className="
            m-0
            min-h-[26px]
            h-auto
            w-full
            font-[family-name:var(--font-poppins)]
            text-[11px]
            max-[1023px]:text-[16px]
            font-normal
            leading-[13px]
            max-[1023px]:leading-[24px]
            text-[#333333]
          "
        >
          {item.description}
        </p>

        {/* BOTTOM ROW */}
        <div
          className="
            mt-auto
            flex
            h-[24px]
            max-[700px]:h-auto
            max-[700px]:flex-wrap
            max-[700px]:gap-3
            max-[700px]:items-start
            w-full
            items-center
            justify-between
          "
        >
          <div
            className="
              flex
              h-[17px]
              items-start
              gap-[5px]
              max-[700px]:h-auto
              max-[700px]:max-w-full
              max-[700px]:flex-wrap
              max-[700px]:gap-x-2
              max-[700px]:gap-y-2
            "
          >
            {item.tags.map((tag) => {
              const tagClass =
                tag === "React"
                  ? "border-[#111111] bg-[#9DD9F2] text-[#111111]"
                  : tag === "TypeScript"
                    ? "border-[#111111] bg-[#F2A7B5] text-[#111111]"
                    : "border-[#DDDDDD] bg-[#F5F5F5] text-[#444444]";

              return (
                <span
                  key={tag}
                  className={`
                    box-border
                    flex
                    h-[17px]
                    items-start
                    rounded-[4px]
                    border
                    px-[7px]
                    py-[3px]
                    font-[family-name:var(--font-poppins)]
                    text-[9px]
                    max-[700px]:h-[22px]
                    max-[700px]:px-2
                    max-[700px]:py-[4px]
                    max-[700px]:text-[10px]
                    max-[700px]:leading-[12px]
                    font-medium
                    leading-[11px]
                    ${tagClass}
                  `}
                >
                  {tag}
                </span>
              );
            })}
          </div>

          <div
            className="
              flex
              h-[24px]
              items-center
              gap-[8px]
              max-[700px]:h-auto
              max-[700px]:gap-2
              max-[700px]:ml-auto
            "
          >
            <a
              href="https://github.com/Shamanth-k/music-widget"
              className="
                box-border
                flex
                h-[24px]
                w-[63px]
                max-[1023px]:h-[44px]
                max-[1023px]:w-auto
                max-[1023px]:items-center
                max-[1023px]:px-4
                items-start
                justify-center
                rounded-[5px]
                border
                border-[#111111]
                bg-white
                px-[12px]
                py-[6px]
                font-[family-name:var(--font-poppins)]
                text-[10px]
                max-[1023px]:text-[12px]
                max-[1023px]:leading-[16px]
                font-semibold
                uppercase
                leading-[12px]
                text-[#111111]
                transition-colors
                hover:bg-[#F8DB6A]
              "
            >
              GITHUB
            </a>

            <a
              href="https://github.com/Shamanth-k/music-widget/releases/tag/v1.0.0"
              className="
                box-border
                flex
                h-[24px]
                w-[89px]
                max-[1023px]:h-[44px]
                max-[1023px]:w-auto
                max-[1023px]:items-center
                max-[1023px]:px-4
                items-start
                justify-center
                rounded-[5px]
                border
                border-[#111111]
                bg-[#111111]
                px-[14px]
                py-[6px]
                font-[family-name:var(--font-poppins)]
                text-[10px]
                max-[1023px]:text-[12px]
                max-[1023px]:leading-[16px]
                font-bold
                uppercase
                leading-[12px]
                text-[#F8DB6A]
                transition-colors
                hover:bg-[#222222]
              "
            >
              DOWNLOAD
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ============================================================

   PLAYGROUND

   ============================================================ */

export default function Playground() {
  return (
    <section
      id="playground"
      className="
        relative
        mx-auto
        w-full
        max-w-[1240px]
        px-[20px]
        pb-[100px]
        max-[700px]:px-4
        max-[700px]:pb-8
      "
    >
      {/* ======================================================

          PLAYGROUND TITLE

         ====================================================== */}

      <div
        data-scroll-reveal
        className="
          relative
          mx-auto
          mt-20
          flex
          w-full
          max-w-[960px]
          flex-col
          items-center
          justify-center
          pb-12
          max-[700px]:mt-6
          max-[700px]:pb-8
        "
      >
        <div className="relative h-[220px] w-full max-[700px]:h-[110px]">
          <TextPressure
            text="PLAYGROUND"
            flex
            alpha={false}
            stroke={false}
            width
            weight
            italic
            radius={0.5}
            smoothing={0.5}
            idle="none"
            idleSpeed={1}
            clickRipple
            textColor="#111111"
            minFontSize={36}
            scale={false}
          />
        </div>
      </div>

      {/* ======================================================

          PLAYGROUND CARDS

         ====================================================== */}

      <div
        data-scroll-reveal
        className="
          grid
          grid-cols-2
          gap-x-[26px]
          gap-y-[26px]
          max-[1250px]:grid-cols-1
          max-[700px]:gap-y-4
        "
      >
        {playgroundItems.map((item, index) => (
          <PlaygroundCard key={index} item={item} />
        ))}
      </div>
    </section>
  );
}
