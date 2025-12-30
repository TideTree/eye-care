// Scientific References and Validation System
import type { ScientificReference, ValidationResult, GameType } from './types';

export interface GameReference {
    gameType: GameType;
    references: ScientificReference[];
    description: string;
    evidenceLevel: 'high' | 'moderate' | 'limited';
    clinicalApplications: string[];
}

export interface DisclaimerContent {
    title: string;
    content: string;
    acknowledgments: string[];
    limitations: string[];
    recommendations: string[];
}

// Comprehensive scientific references for all training games
export const gameReferences: GameReference[] = [
    {
        gameType: 'gabor',
        description: 'Gabor patch training improves contrast sensitivity and visual acuity through perceptual learning mechanisms in the primary visual cortex.',
        evidenceLevel: 'high',
        references: [
            {
                authors: 'Polat, U., Ma-Naim, T., Belkin, M., & Sagi, D.',
                title: 'Improving vision in adult amblyopia by perceptual learning',
                journal: 'Proceedings of the National Academy of Sciences',
                year: 2004,
                doi: '10.1073/pnas.0401200101'
            },
            {
                authors: 'Lu, Z. L., & Dosher, B. A.',
                title: 'Perceptual learning retunes the perceptual template in foveal orientation identification',
                journal: 'Journal of Vision',
                year: 2004,
                doi: '10.1167/4.1.44'
            },
            {
                authors: 'Li, R. W., Ngo, C., Nguyen, J., & Levi, D. M.',
                title: 'Video-game play induces plasticity in the visual system of adults with amblyopia',
                journal: 'PLoS Biology',
                year: 2011,
                doi: '10.1371/journal.pbio.1001135'
            },
            {
                authors: 'Vedamurthy, I., Nahum, M., Huang, S. J., et al.',
                title: 'A dichoptic custom-made action video game as a treatment for adult amblyopia',
                journal: 'Vision Research',
                year: 2015,
                doi: '10.1016/j.visres.2015.08.023'
            }
        ],
        clinicalApplications: [
            'Amblyopia treatment in adults and children',
            'Post-cataract surgery vision rehabilitation',
            'Age-related visual decline intervention',
            'Myopia progression control research'
        ]
    },
    {
        gameType: 'mot',
        description: 'Multiple Object Tracking enhances visual attention, working memory, and executive function through distributed attention networks.',
        evidenceLevel: 'high',
        references: [
            {
                authors: 'Green, C. S., & Bavelier, D.',
                title: 'Action video game modifies visual selective attention',
                journal: 'Nature',
                year: 2003,
                doi: '10.1038/nature01647'
            },
            {
                authors: 'Pylyshyn, Z. W., & Storm, R. W.',
                title: 'Tracking multiple independent targets: Evidence for a parallel tracking mechanism',
                journal: 'Spatial Vision',
                year: 1988,
                doi: '10.1163/156856888X00122'
            },
            {
                authors: 'Romeas, T., Guldner, A., & Faubert, J.',
                title: ' 3D-Multiple Object Tracking training task improves passing decision-making accuracy in soccer players',
                journal: 'Psychology of Sport and Exercise',
                year: 2016,
                doi: '10.1016/j.psychsport.2015.06.002'
            },
            {
                authors: 'Parsons, B., Magill, T., Boucher, A., et al.',
                title: 'Enhancing cognitive function using perceptual-cognitive training',
                journal: 'Clinical EEG and Neuroscience',
                year: 2016,
                doi: '10.1177/1550059414563746'
            }
        ],
        clinicalApplications: [
            'Attention deficit disorder intervention',
            'Cognitive rehabilitation after brain injury',
            'Age-related cognitive decline prevention',
            'Sports vision training'
        ]
    },
    {
        gameType: 'contrast',
        description: 'Contrast sensitivity training improves detection of low-contrast stimuli and functional vision in various lighting conditions.',
        evidenceLevel: 'moderate',
        references: [
            {
                authors: 'Tan, D. T., & Fong, A.',
                title: 'Efficacy of neural vision therapy to enhance contrast sensitivity function and visual acuity in low myopia',
                journal: 'Journal of Cataract & Refractive Surgery',
                year: 2008,
                doi: '10.1016/j.jcrs.2007.11.052'
            },
            {
                authors: 'Campana, G., Camilleri, R., Pavan, A., et al.',
                title: 'Improving visual functions in adult amblyopia with combined perceptual training and transcranial random noise stimulation',
                journal: 'Frontiers in Psychology',
                year: 2014,
                doi: '10.3389/fpsyg.2014.01402'
            },
            {
                authors: 'Astle, A. T., Webb, B. S., & McGraw, P. V.',
                title: 'Can perceptual learning be used to treat amblyopia beyond the critical period of visual development?',
                journal: 'Ophthalmic and Physiological Optics',
                year: 2011,
                doi: '10.1111/j.1475-1313.2011.00858.x'
            }
        ],
        clinicalApplications: [
            'Low vision rehabilitation',
            'Diabetic retinopathy vision training',
            'Glaucoma functional vision improvement',
            'Post-refractive surgery enhancement'
        ]
    },
    {
        gameType: 'vernier',
        description: 'Vernier acuity training improves hyperacuity and fine spatial discrimination through cortical plasticity mechanisms.',
        evidenceLevel: 'moderate',
        references: [
            {
                authors: 'McKee, S. P., & Westheimer, G.',
                title: 'Improvement in vernier acuity with practice',
                journal: 'Perception & Psychophysics',
                year: 1978,
                doi: '10.3758/BF03199672'
            },
            {
                authors: 'Fahle, M., & Edelman, S.',
                title: 'Long-term learning in vernier acuity: Effects of stimulus orientation, range and of feedback',
                journal: 'Vision Research',
                year: 1993,
                doi: '10.1016/0042-6989(93)90135-L'
            },
            {
                authors: 'Levi, D. M., & Li, R. W.',
                title: 'Perceptual learning as a potential treatment for amblyopia: A mini-review',
                journal: 'Vision Research',
                year: 2009,
                doi: '10.1016/j.visres.2009.02.010'
            }
        ],
        clinicalApplications: [
            'Amblyopia hyperacuity training',
            'Fine motor skill enhancement',
            'Precision task performance improvement',
            'Spatial processing disorder intervention'
        ]
    },
    {
        gameType: 'crowding',
        description: 'Crowding training reduces lateral masking effects and improves letter recognition in peripheral vision.',
        evidenceLevel: 'moderate',
        references: [
            {
                authors: 'Chung, S. T.',
                title: 'Learning to identify crowded letters: Does it improve reading speed?',
                journal: 'Vision Research',
                year: 2007,
                doi: '10.1016/j.visres.2007.08.017'
            },
            {
                authors: 'Hussain, Z., Webb, B. S., Astle, A. T., & McGraw, P. V.',
                title: 'Perceptual learning reduces crowding in amblyopia and in the normal periphery',
                journal: 'Journal of Neuroscience',
                year: 2012,
                doi: '10.1523/JNEUROSCI.3845-11.2012'
            },
            {
                authors: 'Maniglia, M., Pavan, A., Sato, G., et al.',
                title: 'Perceptual learning leads to long lasting visual improvement in patients with central vision loss',
                journal: 'Restorative Neurology and Neuroscience',
                year: 2016,
                doi: '10.3233/RNN-150575'
            }
        ],
        clinicalApplications: [
            'Reading speed improvement in low vision',
            'Peripheral vision enhancement',
            'Macular degeneration rehabilitation',
            'Dyslexia intervention research'
        ]
    },
    {
        gameType: 'visual-search',
        description: 'Visual search training improves attention deployment, search efficiency, and target detection in complex scenes.',
        evidenceLevel: 'moderate',
        references: [
            {
                authors: 'Ahissar, M., & Hochstein, S.',
                title: 'Task difficulty and the specificity of perceptual learning',
                journal: 'Nature',
                year: 1997,
                doi: '10.1038/387401a0'
            },
            {
                authors: 'Wang, R., Zhang, J. Y., Klein, S. A., et al.',
                title: 'Task relevancy and demand modulate double-training enabled transfer of perceptual learning',
                journal: 'Vision Research',
                year: 2012,
                doi: '10.1016/j.visres.2012.02.018'
            },
            {
                authors: 'Ball, K., & Sekuler, R.',
                title: 'A specific and enduring improvement in visual motion discrimination',
                journal: 'Science',
                year: 1982,
                doi: '10.1126/science.7134967'
            }
        ],
        clinicalApplications: [
            'Attention deficit intervention',
            'Visual processing speed enhancement',
            'Driving safety improvement',
            'Occupational vision training'
        ]
    },
    {
        gameType: 'schulte',
        description: 'Schulte grid training enhances attention span, peripheral vision awareness, and visual processing speed.',
        evidenceLevel: 'limited',
        references: [
            {
                authors: 'Seitz, A. R., & Watanabe, T.',
                title: 'The phenomenon of task-irrelevant perceptual learning',
                journal: 'Vision Research',
                year: 2009,
                doi: '10.1016/j.visres.2009.08.014'
            },
            {
                authors: 'Deveau, J., Lovcik, G., & Seitz, A. R.',
                title: 'Broad-based visual benefits from training with an integrated perceptual-learning video game',
                journal: 'Vision Research',
                year: 2014,
                doi: '10.1016/j.visres.2014.06.003'
            },
            {
                authors: 'Franceschini, S., Gori, S., Ruffino, M., et al.',
                title: 'Action video games make dyslexic children read better',
                journal: 'Current Biology',
                year: 2013,
                doi: '10.1016/j.cub.2013.01.044'
            }
        ],
        clinicalApplications: [
            'Reading speed enhancement',
            'Attention training for ADHD',
            'Peripheral vision development',
            'Cognitive processing speed improvement'
        ]
    },
    {
        gameType: 'change-detection',
        description: 'Change detection training improves visual working memory capacity and change blindness awareness.',
        evidenceLevel: 'moderate',
        references: [
            {
                authors: 'Klingberg, T.',
                title: 'Training and plasticity of working memory',
                journal: 'Trends in Cognitive Sciences',
                year: 2010,
                doi: '10.1016/j.tics.2010.05.002'
            },
            {
                authors: 'Jaeggi, S. M., Buschkuehl, M., Jonides, J., & Perrig, W. J.',
                title: 'Improving fluid intelligence with training on working memory: a meta-analysis',
                journal: 'Psychonomic Bulletin & Review',
                year: 2008,
                doi: '10.3758/PBR.15.4.692'
            },
            {
                authors: 'Simons, D. J., & Rensink, R. A.',
                title: 'Change blindness: past, present, and future',
                journal: 'Trends in Cognitive Sciences',
                year: 2005,
                doi: '10.1016/j.tics.2004.11.006'
            }
        ],
        clinicalApplications: [
            'Working memory enhancement',
            'Attention deficit treatment',
            'Age-related cognitive decline prevention',
            'Visual monitoring skill improvement'
        ]
    }
];

// Disclaimer and terms content
export const disclaimerContent: DisclaimerContent = {
    title: 'Medical Disclaimer and Terms of Use',
    content: `
EyeCare Pro is an educational and research platform designed to provide vision training exercises based on scientific literature. This platform is NOT a medical device and is NOT intended to diagnose, treat, cure, or prevent any medical condition.

IMPORTANT LIMITATIONS:
• This platform is for educational and research purposes only
• Results are not equivalent to professional eye examinations
• Training games are based on research but individual results may vary
• No medical claims are made regarding treatment efficacy
• Professional eye care cannot be replaced by this platform

BEFORE USING THIS PLATFORM:
• Consult with an eye care professional for any vision concerns
• Obtain proper eye examination and prescription if needed
• Discuss vision training with your healthcare provider
• Stop use if you experience discomfort or vision changes

USER RESPONSIBILITIES:
• Use the platform responsibly and as intended
• Do not rely solely on this platform for vision assessment
• Seek professional medical advice for any eye health concerns
• Report any adverse effects to appropriate healthcare providers
    `,
    acknowledgments: [
        'Research cited is from peer-reviewed scientific journals',
        'Training protocols based on published perceptual learning studies',
        'Platform developed with input from vision science researchers',
        'Continuous updates based on latest scientific evidence'
    ],
    limitations: [
        'Individual results may vary significantly',
        'Training effects may not transfer to all visual tasks',
        'Long-term benefits require consistent practice',
        'Some users may not experience measurable improvements',
        'Platform cannot replace professional eye care',
        'Effectiveness may depend on underlying eye health'
    ],
    recommendations: [
        'Use in conjunction with regular professional eye care',
        'Maintain realistic expectations about outcomes',
        'Practice consistently for optimal results',
        'Take regular breaks to prevent eye strain',
        'Adjust screen brightness and distance appropriately',
        'Stop use if experiencing discomfort or adverse effects'
    ]
};

// Terms of use content
export const termsOfUse = {
    title: 'Terms of Use Agreement',
    sections: [
        {
            title: 'Acceptance of Terms',
            content: 'By using EyeCare Pro, you acknowledge that you have read, understood, and agree to be bound by these terms and the medical disclaimer.'
        },
        {
            title: 'Educational Purpose',
            content: 'This platform is designed for educational and research purposes. It is not a substitute for professional medical advice, diagnosis, or treatment.'
        },
        {
            title: 'User Responsibilities',
            content: 'Users are responsible for their own health and safety while using the platform. Consult healthcare professionals for any medical concerns.'
        },
        {
            title: 'Data Privacy',
            content: 'All user data is stored locally on your device. We do not collect or transmit personal health information to external servers.'
        },
        {
            title: 'Limitation of Liability',
            content: 'The platform providers are not liable for any health outcomes, injuries, or damages resulting from use of this platform.'
        }
    ]
};

// Scientific validation functions
export function getGameReferences(gameType: GameType): GameReference | undefined {
    return gameReferences.find(ref => ref.gameType === gameType);
}

export function getAllReferences(): ScientificReference[] {
    return gameReferences.flatMap(game => game.references);
}

export function validateDOI(doi: string): boolean {
    // DOI format validation: 10.xxxx/xxxxx
    const doiRegex = /^10\.\d{4,}\/[-._;()\/:a-zA-Z0-9]+$/;
    return doiRegex.test(doi);
}

export function formatReference(ref: ScientificReference): string {
    const doiPart = ref.doi ? ` DOI: ${ref.doi}` : '';
    return `${ref.authors} (${ref.year}). ${ref.title}. ${ref.journal}.${doiPart}`;
}

export function generateBibliography(): string {
    const allRefs = getAllReferences();
    const sortedRefs = allRefs.sort((a, b) => {
        // Sort by first author's last name
        const aAuthor = a.authors.split(',')[0].trim();
        const bAuthor = b.authors.split(',')[0].trim();
        return aAuthor.localeCompare(bAuthor);
    });

    return sortedRefs.map(ref => formatReference(ref)).join('\n\n');
}

export function getReferencesForGame(gameType: GameType): string[] {
    const gameRef = getGameReferences(gameType);
    if (!gameRef) return [];

    return gameRef.references.map(ref => formatReference(ref));
}

export function validateScientificBasis(): ValidationResult {
    const errors: string[] = [];

    try {
        // Validate all game types have references
        const gameTypes: GameType[] = ['gabor', 'mot', 'contrast', 'vernier', 'crowding', 'visual-search', 'schulte', 'change-detection'];

        for (const gameType of gameTypes) {
            const gameRef = getGameReferences(gameType);
            if (!gameRef) {
                errors.push(`Missing references for game type: ${gameType}`);
                continue;
            }

            if (gameRef.references.length === 0) {
                errors.push(`No references found for game type: ${gameType}`);
            }

            // Validate DOIs
            for (const ref of gameRef.references) {
                if (ref.doi && !validateDOI(ref.doi)) {
                    errors.push(`Invalid DOI format for reference: ${ref.title}`);
                }

                // Validate publication year
                if (ref.year < 1970 || ref.year > new Date().getFullYear()) {
                    errors.push(`Invalid publication year for reference: ${ref.title}`);
                }

                // Validate required fields
                if (!ref.authors || !ref.title || !ref.journal) {
                    errors.push(`Missing required fields for reference: ${ref.title || 'Unknown'}`);
                }
            }
        }

        // Validate disclaimer content
        if (!disclaimerContent.title || !disclaimerContent.content) {
            errors.push('Incomplete disclaimer content');
        }

        if (disclaimerContent.limitations.length === 0) {
            errors.push('No limitations specified in disclaimer');
        }

        if (disclaimerContent.recommendations.length === 0) {
            errors.push('No recommendations specified in disclaimer');
        }

    } catch (error) {
        errors.push(`Scientific validation failed: ${error}`);
    }

    return { isValid: errors.length === 0, errors };
}

// Generate DOI links
export function generateDOILink(doi: string): string {
    return `https://doi.org/${doi}`;
}

// Check if reference is recent (within last 10 years)
export function isRecentReference(ref: ScientificReference): boolean {
    const currentYear = new Date().getFullYear();
    return (currentYear - ref.year) <= 10;
}

// Get evidence quality summary
export function getEvidenceQualitySummary(): {
    high: number;
    moderate: number;
    limited: number;
    total: number;
} {
    const summary = { high: 0, moderate: 0, limited: 0, total: 0 };

    gameReferences.forEach(game => {
        summary[game.evidenceLevel]++;
        summary.total++;
    });

    return summary;
}

// Export comprehensive reference document
export function generateReferenceDocument(): string {
    const doc = `# EyeCare Pro Scientific References

## Overview
This document contains all scientific references supporting the training games and diagnostic tests in EyeCare Pro. All references are from peer-reviewed journals and represent the current state of research in vision training and perceptual learning.

## Evidence Quality Summary
${JSON.stringify(getEvidenceQualitySummary(), null, 2)}

## Training Game References

${gameReferences.map(game => `
### ${game.gameType.toUpperCase()} Training
**Evidence Level:** ${game.evidenceLevel}
**Description:** ${game.description}

**Clinical Applications:**
${game.clinicalApplications.map(app => `- ${app}`).join('\n')}

**References:**
${game.references.map(ref => `- ${formatReference(ref)}`).join('\n')}
`).join('\n')}

## Medical Disclaimer
${disclaimerContent.content}

## Generated on: ${new Date().toISOString()}
## Total References: ${getAllReferences().length}
`;

    return doc;
}