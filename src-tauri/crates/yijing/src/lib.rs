use serde::{Deserialize, Serialize};
use std::sync::LazyLock;

#[derive(Clone, Copy, Deserialize)]
pub enum Locale {
    #[serde(rename = "zh-CN")]
    SimplifiedChinese,
    #[serde(rename = "zh-Hant")]
    TraditionalChinese,
    #[serde(rename = "en")]
    English,
}

#[derive(Deserialize)]
struct Entry {
    id: String,
    name: String,
    gua_ci: String,
    tuan_ci: String,
    da_xiang: String,
    yao_ci: Vec<String>,
    xiao_xiang: Vec<String>,
}

#[derive(Deserialize, Serialize)]
struct Trigram {
    #[serde(skip_serializing)]
    id: String,
    name: String,
    alias: String,
}

struct Corpus {
    hexagrams: Vec<Entry>,
    trigrams: Vec<Trigram>,
}

static ZH_CN: LazyLock<Corpus> = LazyLock::new(|| Corpus {
    hexagrams: serde_json::from_str(include_str!("../data/zh-CN/64gua.json"))
        .expect("invalid simplified Chinese hexagram data"),
    trigrams: serde_json::from_str(include_str!("../data/zh-CN/xian-tian-8gua.json"))
        .expect("invalid simplified Chinese trigram data"),
});

static ZH_HANT: LazyLock<Corpus> = LazyLock::new(|| Corpus {
    hexagrams: serde_json::from_str(include_str!("../data/zh-Hant/64gua.json"))
        .expect("invalid traditional Chinese hexagram data"),
    trigrams: serde_json::from_str(include_str!("../data/zh-Hant/xian-tian-8gua.json"))
        .expect("invalid traditional Chinese trigram data"),
});

static EN: LazyLock<Corpus> = LazyLock::new(|| Corpus {
    hexagrams: serde_json::from_str(include_str!("../data/en/64gua.json"))
        .expect("invalid English hexagram data"),
    trigrams: serde_json::from_str(include_str!("../data/en/xian-tian-8gua.json"))
        .expect("invalid English trigram data"),
});

impl Locale {
    fn corpus(self) -> &'static Corpus {
        match self {
            Self::SimplifiedChinese => &ZH_CN,
            Self::TraditionalChinese => &ZH_HANT,
            Self::English => &EN,
        }
    }
}

#[derive(Serialize)]
pub struct Passage<'a> {
    text: &'a str,
    image: &'a str,
}

#[derive(Serialize)]
pub struct Line<'a> {
    yang: bool,
    passage: Passage<'a>,
}

/// Line positions in both the pattern and the array run from 初爻 to 上爻.
#[derive(Serialize)]
pub struct Hexagram<'a> {
    pattern: &'a str,
    ordinal: usize,
    name: &'a str,
    judgment: &'a str,
    commentary: &'a str,
    image: &'a str,
    lower: &'a Trigram,
    upper: &'a Trigram,
    lines: [Line<'a>; 6],
    extra: Option<Passage<'a>>,
}

impl Corpus {
    fn index_of(&self, pattern: &str) -> Result<usize, &'static str> {
        self.hexagrams
            .iter()
            .position(|entry| entry.id == pattern)
            .ok_or("invalid hexagram pattern")
    }

    fn trigram(&self, id: &str) -> &Trigram {
        self.trigrams
            .iter()
            .find(|trigram| trigram.id == id)
            .expect("trigram is missing from the corpus")
    }

    fn hexagram(&self, index: usize) -> Hexagram<'_> {
        let entry = &self.hexagrams[index];
        let passage = |position: usize| Passage {
            text: entry.yao_ci[position].as_str(),
            image: entry.xiao_xiang[position].as_str(),
        };

        Hexagram {
            pattern: &entry.id,
            ordinal: index + 1,
            name: &entry.name,
            judgment: &entry.gua_ci,
            commentary: &entry.tuan_ci,
            image: &entry.da_xiang,
            lower: self.trigram(&entry.id[..3]),
            upper: self.trigram(&entry.id[3..]),
            lines: std::array::from_fn(|position| Line {
                yang: entry.id.as_bytes()[position] == b'1',
                passage: passage(position),
            }),
            extra: (entry.yao_ci.len() == 7).then(|| passage(6)),
        }
    }
}

pub fn read(locale: Locale, pattern: &str) -> Result<Hexagram<'static>, &'static str> {
    let corpus = locale.corpus();
    Ok(corpus.hexagram(corpus.index_of(pattern)?))
}

pub fn draw(locale: Locale, current: Option<&str>) -> Result<Hexagram<'static>, &'static str> {
    let corpus = locale.corpus();
    let count = corpus.hexagrams.len();
    let index = if let Some(pattern) = current {
        let excluded = corpus.index_of(pattern)?;
        let index = rand::random_range(0..count - 1);
        index + usize::from(index >= excluded)
    } else {
        rand::random_range(0..count)
    };
    Ok(corpus.hexagram(index))
}

pub fn flip(
    locale: Locale,
    pattern: &str,
    position: usize,
) -> Result<Hexagram<'static>, &'static str> {
    let corpus = locale.corpus();
    corpus.index_of(pattern)?;
    let replacement = match pattern.as_bytes().get(position) {
        Some(b'1') => "0",
        Some(b'0') => "1",
        _ => return Err("invalid line position"),
    };

    let mut changed = pattern.to_owned();
    changed.replace_range(position..=position, replacement);
    Ok(corpus.hexagram(corpus.index_of(&changed)?))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    const LOCALE: Locale = Locale::SimplifiedChinese;

    #[test]
    fn corpus_covers_every_pattern_and_matches_each_yao() {
        for locale in [LOCALE, Locale::TraditionalChinese, Locale::English] {
            let corpus = locale.corpus();
            let mut patterns = HashSet::new();
            assert_eq!(corpus.hexagrams.len(), 64);
            assert_eq!(corpus.trigrams.len(), 8);
            for trigram in &corpus.trigrams {
                assert!(!trigram.name.trim().is_empty());
                assert!(!trigram.alias.trim().is_empty());
            }

            for (index, entry) in corpus.hexagrams.iter().enumerate() {
                assert_eq!(entry.id, LOCALE.corpus().hexagrams[index].id);
                assert_eq!(entry.id.len(), 6);
                assert!(patterns.insert(&entry.id));
                for text in [&entry.name, &entry.gua_ci, &entry.tuan_ci, &entry.da_xiang] {
                    assert!(!text.trim().is_empty());
                }

                let has_extra = matches!(entry.id.as_str(), "111111" | "000000");
                assert_eq!(entry.yao_ci.len(), 6 + usize::from(has_extra));
                assert_eq!(entry.xiao_xiang.len(), entry.yao_ci.len());
                assert!(entry.yao_ci.iter().all(|text| !text.trim().is_empty()));
                assert!(entry.xiao_xiang.iter().all(|text| !text.trim().is_empty()));

                let gua = read(locale, &entry.id).unwrap();
                assert_eq!(gua.ordinal, index + 1);
                assert_eq!(gua.extra.is_some(), has_extra);
                for (bit, line) in entry.id.bytes().zip(gua.lines) {
                    assert!(matches!(bit, b'1' | b'0'));
                    assert_eq!(line.yang, bit == b'1');
                    if !matches!(locale, Locale::English) {
                        let number = if line.yang { '九' } else { '六' };
                        assert!(line.passage.text.chars().take(2).any(|c| c == number));
                    }
                }
            }
            assert!(read(locale, "999999").is_err());
        }
    }

    #[test]
    fn each_flip_changes_only_the_requested_position_and_is_reversible() {
        let corpus = LOCALE.corpus();
        for entry in &corpus.hexagrams {
            for position in 0..6 {
                let changed = flip(LOCALE, &entry.id, position).unwrap();
                assert_ne!(changed.name, entry.name);
                for (offset, (before, after)) in
                    entry.id.bytes().zip(changed.pattern.bytes()).enumerate()
                {
                    assert_eq!(before != after, offset == position);
                }
                assert_eq!(
                    flip(LOCALE, changed.pattern, position).unwrap().pattern,
                    entry.id
                );
            }
        }

        assert_eq!(flip(LOCALE, "111111", 0).unwrap().name, "姤");
        assert_eq!(flip(LOCALE, "111111", 5).unwrap().name, "夬");
        assert!(flip(LOCALE, "111111", 6).is_err());
        assert!(flip(LOCALE, "999999", 0).is_err());
    }

    #[test]
    fn draw_returns_a_hexagram_and_skips_the_current_one() {
        assert!((1..=64).contains(&draw(LOCALE, None).unwrap().ordinal));
        for entry in &LOCALE.corpus().hexagrams {
            assert_ne!(draw(LOCALE, Some(&entry.id)).unwrap().pattern, entry.id);
        }
        assert!(draw(LOCALE, Some("100")).is_err());
    }
}
