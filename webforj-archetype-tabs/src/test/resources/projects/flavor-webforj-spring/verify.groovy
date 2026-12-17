def parent = javax.xml.parsers.DocumentBuilderFactory.newInstance().newDocumentBuilder()
    .parse(new File(context.projectDir, "pom.xml")).getElementsByTagName("parent").item(0)
assert parent.getElementsByTagName("artifactId").item(0).textContent == "spring-boot-starter-parent"
assert parent.getElementsByTagName("version").item(0).textContent == "4.2.0"
