testsuite gamebox:
    before testcase:
        run Jump("start")
        advance until screen "choice"

    testcase mountains:
        click "The mountains?"
        advance until "I think I would prefer the mountains."

    testcase beach:
        click "The beach?"
        advance until "I think I would prefer the beach."
