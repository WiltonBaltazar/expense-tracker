<?php

// One catalogue for both sides: the React forms import this same JSON file.
return json_decode(file_get_contents(__DIR__.'/../resources/data/finance.json'), true, flags: JSON_THROW_ON_ERROR);
