import Link from "next/link";

/**
 * The creator's own header — create_desktop.html's `#mainHdr.hdrCreate`
 * (2026-10-21): the logo, the three steps centred over the page, and "Back
 * to Home" where the site header has its account buttons.
 *
 * Pinned like the site header (`position: fixed`), with the same spacer and
 * the same logo and gutter steps — those are the shared `#mainHdr` rules,
 * see layout/Header.tsx. The steps are absolutely centred and disappear at
 * 1150 and below, where they would run into the logo.
 */

const steps = ["Choose QR Type", "Add Content", "Customize & Download"];

export function CreateHeader({
  current = 1,
  logoOnly = false,
  help = false,
  backLabel,
  onBack,
}: {
  current?: number;
  logoOnly?: boolean;
  /**
   * create_customize_mobile_stacked.html's `#mainHdr.hdrCust`: the logo and a
   * Help icon, nothing else. Help opens the Help Center in a new tab so the
   * customer never leaves the creation flow. (The file has it open the scan
   * quality tooltip; JB, 2026-12-09: the two icons have separate functions.)
   */
  help?: boolean;
  /** Step 3 (create_customize_desktop.html): "Back / Edit Content". */
  backLabel?: string;
  onBack?: () => void;
}) {
  return (
    <>
      <div aria-hidden="true" className="h-[71px] min-[1300px]:h-[83px]" />
      <header className="fixed top-0 left-0 z-40 w-full border-b border-line bg-white py-px">
        <div className={`relative flex items-center justify-between ${help ? "max-md:px-[3.125vw]" : ""} [@media(min-width:768px)_and_(max-width:1024px)]:mx-5 [@media(min-width:1025px)_and_(max-width:1299px)]:mx-5 min-[1025px]:px-5`}>
          <h1>
            <Link
              href="/"
              className="block h-[68px] w-[153px] overflow-hidden bg-[url(/brand/logo.svg)] bg-contain bg-left bg-no-repeat -indent-[8000px] text-[20px] font-bold whitespace-nowrap min-[1300px]:h-[80px]"
            >
              BarcodesQR
            </Link>
          </h1>

          {/* create_desktop_*.html (step 2) has the logo alone: the card carries
              its own step rail, and Back is in its footer. */}
          {!logoOnly && (
          <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center [@media(max-width:1150px)]:hidden">
            {steps.map((label, i) => {
              const on = i + 1 === current;
              // Step 3's file marks earlier steps done (`.stp.cpl`): a tick in
              // a blue-tinted dot, the name in grey.
              const done = i + 1 < current;
              return (
                <div
                  key={label}
                  aria-current={on ? "step" : undefined}
                  className="flex items-center after:mx-[14px] after:h-[2px] after:w-[38px] after:rounded-[2px] after:bg-cd-step-rule after:content-[''] last:after:hidden"
                >
                  <div
                    className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-bold ${
                      on ? "bg-primary text-white" : done ? "bg-cd-step-done text-primary" : "bg-cd-step text-muted"
                    }`}
                  >
                    {done ? (
                      <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className="block h-[14px] w-[14px]">
                        <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <h5
                    className={`ml-2.5 text-[15px] leading-[normal] whitespace-nowrap ${
                      on ? "font-bold text-primary" : done ? "font-semibold text-muted" : "font-semibold text-faint"
                    }`}
                  >
                    {label}
                  </h5>
                </div>
              );
            })}
          </div>

          )}

          {!logoOnly && onBack && (
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onBack();
            }}
            className="my-2.5 flex items-center gap-2 rounded-[12px] border border-cd-btn-line bg-white px-4 py-2.5 text-[14.5px] leading-[normal] font-semibold text-ink"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 flex-none"
            >
              <path d="M19 12H5"></path>
              <path d="m12 19-7-7 7-7"></path>
            </svg>
            {backLabel ?? "Back"}
          </a>
          )}

          {!logoOnly && !onBack && (
          <Link
            href="/"
            className="my-2.5 flex items-center gap-2 rounded-[12px] border border-cd-btn-line bg-white px-4 py-2.5 text-[14.5px] leading-[normal] font-semibold text-ink"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 flex-none"
            >
              <path d="M19 12H5"></path>
              <path d="m12 19-7-7 7-7"></path>
            </svg>
            Back to Home
          </Link>
          )}

          {help && (
            <span className="relative -mr-2 inline-flex">
              <Link
                href="/help"
                target="_blank"
                aria-label="Help"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="block h-[26px] w-[26px]">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                  <path d="M12 17h.01"></path>
                </svg>
              </Link>
            </span>
          )}
        </div>
      </header>
    </>
  );
}
