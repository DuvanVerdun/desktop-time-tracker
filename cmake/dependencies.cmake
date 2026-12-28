include(FetchContent)

if(BUILD_TESTING)
    set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
    set(BUILD_GMOCK OFF CACHE BOOL "" FORCE)
    set(INSTALL_GTEST OFF CACHE BOOL "" FORCE)
    FetchContent_Declare(googletest
        URL https://github.com/google/googletest/archive/refs/tags/v1.18.0.tar.gz
        URL_HASH SHA256=6e3191c1455468b3fc35a417fb565c1c5071aee1b7e7f85e30cf48a98d37d8b5
        SYSTEM)
    FetchContent_MakeAvailable(googletest)
endif()

FetchContent_Declare(sqlite
    URL https://sqlite.org/2026/sqlite-amalgamation-3550000.zip
    URL_HASH SHA3_256=d1ae05ff834bde94ce8d795034d3727ea12fae09711b96703539ba580b824214
    SYSTEM)
FetchContent_MakeAvailable(sqlite)
add_library(sqlite3 STATIC ${sqlite_SOURCE_DIR}/sqlite3.c)
target_include_directories(sqlite3 SYSTEM PUBLIC ${sqlite_SOURCE_DIR})
target_compile_definitions(sqlite3 PRIVATE SQLITE_DQS=0 SQLITE_OMIT_LOAD_EXTENSION)

FetchContent_Declare(httplib
    URL https://github.com/yhirose/cpp-httplib/archive/refs/tags/v0.73.0.tar.gz
    URL_HASH SHA256=edb729bc92a6df6ccc803fca25177a051cc3263397a8e234d12ca1520651da69
    SOURCE_SUBDIR headers_only
    SYSTEM)
FetchContent_Declare(json
    URL https://github.com/nlohmann/json/releases/download/v3.12.0/json.tar.xz
    URL_HASH SHA256=42f6e95cad6ec532fd372391373363b62a14af6d771056dbfc86160e6dfff7aa
    SOURCE_SUBDIR headers_only
    SYSTEM)
FetchContent_MakeAvailable(httplib json)
add_library(web_libraries INTERFACE)
target_include_directories(web_libraries SYSTEM INTERFACE ${httplib_SOURCE_DIR} ${json_SOURCE_DIR}/include)
target_link_libraries(web_libraries INTERFACE ws2_32)
