import { Plane } from "lucide-react";

function SignupArt() {
  return (
    <>
      {/* PocketFlow Custom Logo */}

      <div className="brand">
        <svg
          width="40"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
        >
          <path
            fill="#FF986E"
            d="M4 16 25 3Q30 0 32 6L36 19H4Z"
          />

          <path
            fill="#5746DA"
            d="M2 14Q2 9 8 9H25A13 13 0 0 1 25 35H12Q2 35 2 25Z"
          />

          <path
            fill="#FFFFFF"
            d="M12 29V17H24A5 5 0 0 1 24 27H19V23H24A1 1 0 0 0 24 21H16V29Z"
          />
        </svg>

        <span>PocketFlow</span>
      </div>

      {/* Illustration Panel */}

      <aside
        className="horizon"
        aria-label="Example savings goal"
      >
        {/* Brand Tagline */}

        <h2>
          Small steps.
          <em>Bigger horizons.</em>
        </h2>

        {/* Sunset */}

        <div className="sun"></div>

        {/* Landscape Illustration */}

        <svg
          className="scenery"
          viewBox="0 0 600 800"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            {/* Lake Gradient */}

            <linearGradient id="lake" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFC3A3" />

              <stop offset="100%" stopColor="#7061C1" />
            </linearGradient>

            {/* Pine Tree Shape */}

            <path
              id="pine"
              d="
                M0 0
                -5 15
                -2 13
                -8 25
                -4 23
                -11 36
                -6 33
                -14 49
                -9 46
                -17 65
                H17
                L9 46
                14 49
                6 33
                11 36
                4 23
                8 25
                2 13
                5 15
                Z
              "
            />
          </defs>

          {/* Stars */}

          {Array.from({ length: 60 }, (_, index) => (
            <circle
              key={index}
              cx={(index * 137) % 600}
              cy={(index * index * 53) % 340}
              r={index % 4 === 0 ? 1.6 : 0.85}
              fill="#FFFFFF88"
            />
          ))}

          {/* Sparkling Stars */}

          <path
            d="
              M110 70
              Q110 86 95 86
              Q110 86 110 102
              Q110 86 125 86
              Q110 86 110 70

              M510 217
              Q510 231 498 231
              Q510 231 510 245
              Q510 231 522 231
              Q510 231 510 217
            "
            fill="#FFF6DD"
            stroke="#FFF6DD"
          />

          {/* Flying Birds */}

          <path
            d="
              M197 359
              q10-2 16 6
              q3-10 13-12

              M239 330
              q7 0 11 5
              q3-6 10-7

              M164 339
              q6 1 9 5
              q1-7 7-8
            "
            fill="none"
            stroke="#503C74"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Background Mountains */}

          <path
            fill="#D58597"
            d="
              M0 402
              86 375
              185 435
              245 417
              329 459
              430 423
              480 431
              600 360
              V510H0Z
            "
          />

          {/* Second Mountain Layer */}

          <path
            fill="#AC709D"
            d="
              M0 340
              58 371
              94 385
              161 432
              224 446
              288 472
              366 452
              405 459
              522 397
              600 386
              V525H0Z
            "
          />

          {/* Third Mountain Layer */}

          <path
            fill="#76579E"
            d="
              M0 405
              90 423
              168 467
              300 497
              402 476
              528 413
              600 400
              V540H0Z
            "
          />

          {/* Lake */}

          <path
            fill="url(#lake)"
            d="M0 497H600V800H0Z"
          />

          {/* Sunlight Reflection */}

          {Array.from({ length: 20 }, (_, index) => (
            <ellipse
              key={index}
              cx={345 + 24 * Math.sin(index * 3.5)}
              cy={500 + index * 5}
              rx={42 - index * 1.7}
              ry="1.4"
              fill="#FFEFD499"
            />
          ))}

          {/* Foreground Mountains */}

          <path
            fill="#554694"
            d="
              M0 408
              Q89 436 139 480
              L277 516H0Z

              M600 423
              520 478
              399 507H600Z
            "
          />

          <path
            fill="#382E75"
            d="
              M0 460
              Q132 538 265 549
              L0 572Z

              M600 467
              Q521 529 345 564
              L600 609Z
            "
          />

          <path
            fill="#241F59"
            d="M0 525Q300 723 600 526V800H0Z"
          />

          {/* Pine Forest */}

          <g fill="#191840">
            {Array.from({ length: 54 }, (_, index) => (
              <use
                key={index}
                href="#pine"
                transform={`
                  translate(
                    ${index * 12}
                    ${
                      609 -
                      Math.abs(index - 25) * 5 +
                      ((index * 37) % 43)
                    }
                  )
                  scale(${1 + (index % 3) * 0.27})
                `}
              />
            ))}

            <path
              d="M0 547L300 675L600 547V800H0Z"
            />
          </g>
        </svg>

        {/* Savings Goal Card */}

        <div className="goal">
          <Plane
            size={24}
            strokeWidth={2}
            aria-hidden="true"
          />

          <div>
            Japan trip

            <small>₹64,000 of ₹80,000 saved</small>
          </div>

          <strong>80%</strong>
        </div>
      </aside>
    </>
  );
}

export default SignupArt;