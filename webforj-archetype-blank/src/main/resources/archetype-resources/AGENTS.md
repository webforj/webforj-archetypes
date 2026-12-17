#set( $symbol_pound = '#' )
${symbol_pound} AGENTS.md

#if( ${language} == "kotlin" )
This is a webforJ project written in Kotlin: the UI is built by composing webforJ components through the webforJ Kotlin DSL.
#else
This is a webforJ project: the UI is built by composing webforJ components in Java.
#end

${symbol_pound}${symbol_pound} Commands

- `mvn` — dev mode. The default goal (`compile webforj:watch <run>`) compiles the frontend, watches `src/main/frontend`, and serves the app.
- `mvn test` — run the tests.
- `mvn -Pprod package` — production build into `target/`.

#if( ${language} == "kotlin" )
Java version, Kotlin version, dependencies, plugins, and the run goal are declared in `pom.xml` — read them there instead of assuming.
#else
Java version, dependencies, plugins, and the run goal are declared in `pom.xml` — read them there instead of assuming.
#end

${symbol_pound}${symbol_pound} Layout

#if( ${language} == "kotlin" )
- `src/main/kotlin/.../Application.kt` — entry point, `class Application : App()`. `@Routify` scans the `views` package and `@BundleEntry("app.css")` loads the app stylesheet.
- `src/main/kotlin/.../views/` — routes. Each is a `@Route`-annotated `Composite`.
#else
- `src/main/java/.../Application.java` — entry point, `extends App`. `@Routify` scans the `views` package and `@BundleEntry("app.css")` loads the app stylesheet.
- `src/main/java/.../views/` — routes. Each is a `@Route`-annotated `Composite`.
#end
- `src/main/frontend/` — frontend sources compiled by the webforJ Maven plugin. `app.css` lives here.
- `src/main/resources/` — `webforj.conf`, or `application.properties` on Spring, for runtime config.

${symbol_pound}${symbol_pound} webforJ MCP server

Already configured in this repo at `https://mcp.webforj.com/mcp`.

- Resolve the webforJ version from `pom.xml`, and scope every answer to it.
- Look up webforJ classes, methods, and annotations through the server — don't guess them.
#if( ${language} == "kotlin" )
- Kotlin DSL builders live under `type: "kotlin"` in the knowledge base — search that type, not `"sample"`, when writing Kotlin.
#end
- Validate every `--dwc-*` CSS token through the server before using it.

#if( ${language} == "kotlin" )
${symbol_pound}${symbol_pound} Kotlin DSL

- Prefer the DSL builders (`h1 { }`, `flexLayout { }`, slot builders like `headerSlot { }`) over creating components and calling `add(...)`.
- Prefer property syntax (`spacing = "0"`, `styles["margin"] = "0"`) over `setX(...)` calls.
- Extension helpers such as `100.percent` and `prefixSlot { }` come from `com.webforj.kotlin.extension` — import them rather than reimplementing.
- Declare the app as a `class`, not an `object`. webforJ creates one instance for each session.

#end
${symbol_pound}${symbol_pound} Testing

#if( ${language} == "kotlin" )
Tests use the webforJ TestBed and live in `src/test/kotlin/.../views/` as `<View>Test.kt`. `mvn test` runs them, without a browser or a server. A test class carries `@WebforjTest(app = Application::class)`, receives a `WebforjTestbed` parameter, navigates with `context.navigate(View::class.java)`, interacts through `UserInteraction` and finds components through `ComponentLocator`. Add one test class per view.
#else
Tests use the webforJ TestBed and live in `src/test/java/.../views/` as `<View>Test.java`. `mvn test` runs them, without a browser or a server. A test class carries `@WebforjTest(app = Application.class)`, receives a `WebforjTestbed` parameter, navigates with `context.navigate(View.class)`, interacts through `UserInteraction` and finds components through `ComponentLocator`. Add one test class per view.
#end

${symbol_pound}${symbol_pound} Do's and Don'ts

- **Do** style with DWC tokens (`--dwc-*`) and set the app color via `--dwc-color-primary-seed` in `src/main/frontend/app.css`.
- **Do** follow the DWC design system — https://dwc.style/docs/design.md is the full token catalog (colors, typography, spacing, shadows, motion) and component recipes. Every value is a `var(--dwc-*)` token you consume directly.
- **Do** add a `<View>Test` for each new view, and run `mvn test` before finishing.
- **Don't** hardcode colors, sizes, or raw CSS values — use `--dwc-*` tokens.
- **Don't** guess webforJ APIs or token names — resolve them through the MCP server.
- **Don't** edit anything under `target/` or other generated output.
- **Don't** add dependencies or change the build without checking `pom.xml` first.
