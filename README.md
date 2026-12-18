# webforJ Archetypes

[![Publish](https://github.com/webforj/webforj-archetypes/actions/workflows/publish.yml/badge.svg)](https://github.com/webforj/webforj-archetypes/actions/workflows/publish.yml)

This repository hosts several application starters to scaffold webforJ applications.

## Using the Available Archetypes

Navigate to the folder where you want to create your new project, then run the following command. Replace `${webforj-archetype-X}` with the [desired archetype](#available-archetypes) name, `${webforj.version}` with the version you want to use, `${flavor}` with your preferred [flavor](#flavor-options), and `${language}` with the [language](#language-options) of the generated sources.

> **Note:** If you don't know which version to use, replace `${webforj.version}` with `LATEST`.

```shell
mvn -B archetype:generate \
-DarchetypeGroupId=com.webforj \
-DarchetypeArtifactId=${webforj-archetype-X} \
-DarchetypeVersion=${webforj.version} \
-DgroupId=org.example \
-DartifactId=my-webapp \
-Dversion=1.0-SNAPSHOT \
-Dflavor=${flavor} \
-Dlanguage=${language}
```

## Flavor Options

The `flavor` parameter allows you to choose between different webforJ project configurations:

| Flavor | Description |
|--------|-------------|
| **webforj** | Creates a standard webforJ application without Spring framework dependencies, suitable for traditional webforJ deployments. |
| **webforj-spring** | Creates a Spring Boot-based webforJ application with Spring framework integration, dependency injection, and web server capabilities. |
| **webforj-bbj** | Creates a standard webforJ application that runs in BBjServices through BBjShip, the webforJ BBj plugin. `mvn` starts a development run on the local BBj and `mvn install` deploys the application. |

## Language Options

The `language` parameter selects the language of the generated sources. It is optional and every language supports all flavors. The generated project builds with Maven and has the same views, styles, and tests in each language.

| Language | Description |
|----------|-------------|
| **java** | Generates Java sources. This is the default. |
| **kotlin** | Generates Kotlin sources that use the [webforJ Kotlin DSL](https://docs.webforj.com/docs/integrations/kotlin-dsl/overview). |

Kotlin projects need Java 21 or newer and no separate Kotlin installation.

> **Note:** Kotlin reserves words such as `in`, `is`, and `object`. Pass a `-Dpackage` without them, since a package such as `in.example.app` doesn't compile in Kotlin.

## Available Archetypes

| Archetype Name | Description |
|----------------|-------------|
| **webforj-archetype-sidemenu** | A starting project with a side menu and navigation in the content area. |
| **webforj-archetype-tabs** | A starting project with a simple tabbed interface. |
| **webforj-archetype-hello-world** | A webforJ "Hello World" starter. |
| **webforj-archetype-blank** | A blank starter project for webforJ applications. |

## Language Parity

Every archetype looks and behaves the same in each language. When you change a view, a component, or a test in one language, make the same change in the others. The parity check generates each archetype in every language, runs the applications, and compares the rendered pages, the screenshots in light and dark mode, the routes, and the interactions with the Java version.

Install the archetypes after a change, then run the check:

```shell
mvn install -DskipTests -Darchetype.test.skip=true
npm ci && npx playwright install chromium
npm run parity                          # webforj-spring and webforj
npm run parity -- --archetype tabs      # one archetype
npm run parity:bbj                      # webforj-bbj, needs BBjServices and BBjShip on this machine
```

The `webforj` flavor runs on port 8080, which has to be free. The check covers `webforj-spring` and `webforj` on every pull request, `webforj-bbj` only runs locally.

Failures name the page, the element, and the values in both languages. `npx playwright show-report .generated-parity/report` opens the report with the screenshots side by side. A message that an app did not load correctly means that it couldn't be compared, not that the languages differ.
